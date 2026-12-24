import type { Contestant } from '../types/game';

export interface TeamTurnData {
  teamTurnMode?: boolean;
  rotateTeamPlayers?: boolean;
  activeTeamTurn?: 'team1' | 'team2';
  team1TurnIndex?: number;
  team2TurnIndex?: number;
}

export interface TeamMatchShape {
  playerMode?: 'individual' | 'teams';
  team1Name?: string;
  team2Name?: string;
  team1Ids?: string[];
  team2Ids?: string[];
}

export function getTeamTurnInfo(
  match: TeamMatchShape | undefined,
  data: TeamTurnData | undefined,
  contestants: Contestant[]
) {
  const isTeamsMode = match?.playerMode === 'teams';
  const isTeamTurnActive = isTeamsMode && Boolean(data?.teamTurnMode);
  const isRotateActive = isTeamsMode && data?.rotateTeamPlayers !== false;
  const activeTeamTurn: 'team1' | 'team2' =
    data?.activeTeamTurn === 'team2' ? 'team2' : 'team1';

  const team1Name = match?.team1Name || 'Team One';
  const team2Name = match?.team2Name || 'Team Two';
  const activeTeamName = activeTeamTurn === 'team2' ? team2Name : team1Name;

  const t1Ids = Array.isArray(match?.team1Ids) ? match.team1Ids : [];
  const t2Ids = Array.isArray(match?.team2Ids) ? match.team2Ids : [];
  const t1Idx = data?.team1TurnIndex ?? 0;
  const t2Idx = data?.team2TurnIndex ?? 0;

  const t1ActiveId =
    isRotateActive && t1Ids.length > 0 ? t1Ids[t1Idx % t1Ids.length] : null;
  const t2ActiveId =
    isRotateActive && t2Ids.length > 0 ? t2Ids[t2Idx % t2Ids.length] : null;

  const activeTeamIds = activeTeamTurn === 'team2' ? t2Ids : t1Ids;
  const activeTeamPlayerId = activeTeamTurn === 'team2' ? t2ActiveId : t1ActiveId;
  const activeTeamPlayerName = activeTeamPlayerId
    ? contestants.find((c) => c.id === activeTeamPlayerId)?.name ?? null
    : null;
  const t1ActiveName = t1ActiveId
    ? contestants.find((c) => c.id === t1ActiveId)?.name ?? null
    : null;
  const t2ActiveName = t2ActiveId
    ? contestants.find((c) => c.id === t2ActiveId)?.name ?? null
    : null;

  const isPlayerAllowed = (contestantId: string): boolean => {
    if (!isTeamsMode) return true;
    if (!contestantId) return false;
    if (isTeamTurnActive) {
      if (isRotateActive && activeTeamPlayerId) {
        return contestantId === activeTeamPlayerId;
      }
      return activeTeamIds.includes(contestantId);
    }
    if (isRotateActive) {
      if (t1Ids.length === 0 && t2Ids.length === 0) return true;
      return contestantId === t1ActiveId || contestantId === t2ActiveId;
    }
    return true;
  };

  return {
    isTeamsMode,
    isTeamTurnActive,
    isRotateActive,
    activeTeamTurn,
    team1Name,
    team2Name,
    activeTeamName,
    t1Ids,
    t2Ids,
    activeTeamIds,
    t1ActiveId,
    t2ActiveId,
    t1ActiveName,
    t2ActiveName,
    activeTeamPlayerId,
    activeTeamPlayerName,
    isPlayerAllowed,
  };
}

export function getNextTeamTurnPatch(
  match: TeamMatchShape | undefined,
  data: TeamTurnData | undefined
): Pick<TeamTurnData, 'activeTeamTurn' | 'team1TurnIndex' | 'team2TurnIndex'> {
  const isTeamsMode = match?.playerMode === 'teams';
  const isTeamTurn = isTeamsMode && Boolean(data?.teamTurnMode);
  const isRotate = isTeamsMode && data?.rotateTeamPlayers !== false;
  const curTurn: 'team1' | 'team2' =
    data?.activeTeamTurn === 'team2' ? 'team2' : 'team1';

  return {
    activeTeamTurn: isTeamTurn ? (curTurn === 'team2' ? 'team1' : 'team2') : curTurn,
    team1TurnIndex:
      isRotate && (!isTeamTurn || curTurn === 'team1')
        ? (data?.team1TurnIndex ?? 0) + 1
        : data?.team1TurnIndex ?? 0,
    team2TurnIndex:
      isRotate && (!isTeamTurn || curTurn === 'team2')
        ? (data?.team2TurnIndex ?? 0) + 1
        : data?.team2TurnIndex ?? 0,
  };
}

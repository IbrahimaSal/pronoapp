export const STREAM_NAME = 'match.events';

export const StreamEvent = {
  MATCH_KICKED_OFF: 'match.kicked_off',
  SCORE_UPDATED: 'score.updated',
  INCIDENT_OCCURRED: 'incident.occurred',
  MATCH_FINISHED: 'match.finished',
  MATCH_POSTPONED: 'match.postponed',
  FIXTURES_SYNCED: 'fixtures.synced',
} as const;

export type StreamEventType = (typeof StreamEvent)[keyof typeof StreamEvent];

// State contract: the type of every value Session Groups keeps in $.state.
// Empty until P3 adds the domain (SPEC §5).
export interface SessionGroupsState {}

declare module 'claude-code' {
  interface PluginState {
    'session-groups': SessionGroupsState
  }
}

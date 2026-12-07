/**
 * notificationRouter — maps notification data payload → navigation action.
 *
 * Source SPEC: docs/sessions/fcm-push-notifications/SPEC.md § Phase 5.
 * Sibling: docs/sessions/parent-notification-feed/SPEC.md (this module is shared).
 *
 * The Edge Function (Phase 3) attaches a minimal data payload:
 *   { type, entity_id, child_id, family_id }
 *
 * Tap on the toast OR tap on the system tray → this module resolves the type
 * and dispatches via the navigation ref. Per Phase 5 SPEC:
 *   - parent_sos → ParentDashboard + scroll to child card
 *   - reward_redeemed → ParentRewards tab
 *   - parent_engagement → ParentDashboard
 *   - family_joined → ParentDashboard
 *   - kid_engagement → child dashboard (kid side)
 *   - reward_approved → child rewards screen (kid side)
 *
 * Wiring to actual navigation happens in App.tsx via createNavigationContainerRef.
 */

export type PushNotificationData = {
  type?: string;
  entity_id?: string;
  child_id?: string;
  family_id?: string;
};

export type RouteAction =
  | { kind: 'parent_dashboard'; childId?: string }
  | { kind: 'parent_rewards'; entityId?: string; childId?: string }
  | { kind: 'parent_tasks'; childId?: string }
  | { kind: 'child_dashboard' }
  | { kind: 'child_rewards' }
  // pkg/next-day-handoff C1 — the day-1 routine reminder's whole promise is
  // "sit with {child} now, at routine time". So its tap lands the parent IN the
  // child's routine screen (View-as-Child), not a cold parent dashboard. The
  // caller enters preview by passing `childId` as ParentDashboard's previewChildId
  // param, reusing the existing consumer (ParentDashboardScreen ~L591 →
  // enterChildPreview) that UStep8's shared-device reset already relies on.
  | { kind: 'child_preview'; childId?: string }
  | { kind: 'noop' };

/**
 * Pure mapping from data payload → semantic action. Side-effect free.
 * Caller dispatches the action via navigation ref.
 */
export function resolveRouteAction(data: PushNotificationData): RouteAction {
  switch (data.type) {
    case 'parent_sos':
      return { kind: 'parent_dashboard', childId: data.child_id };
    case 'reward_redeemed':
      return { kind: 'parent_rewards', entityId: data.entity_id, childId: data.child_id };
    case 'reward_redemption_requested':
      return { kind: 'parent_rewards', entityId: data.entity_id, childId: data.child_id };
    case 'task_completed':
      return { kind: 'parent_tasks', childId: data.child_id };
    case 'child_suggestion':
      return { kind: 'parent_tasks', childId: data.child_id };
    case 'quest_milestone':
      return { kind: 'parent_dashboard', childId: data.child_id };
    case 'parent_engagement':
      return { kind: 'parent_dashboard', childId: data.child_id };
    case 'anchor_recovery':
      // spec-typed-toucan — tapping the "child hasn't been active" nudge lands
      // on the parent dashboard, where the "Recommended now" card surfaces the
      // comeback action for this child.
      return { kind: 'parent_dashboard', childId: data.child_id };
    case 'child_vibe_shared':
      // pkg/vibe-share-notification — tap lands on the parent dashboard, scrolled
      // to the child who shared their mood (same destination as parent_sos).
      return { kind: 'parent_dashboard', childId: data.child_id };
    case 'family_joined':
      return { kind: 'parent_dashboard' };
    case 'child_invite_reminder':
      // Evening reminder (059) — the dashboard's "Invite a child" card is where
      // the parent sends the link.
      return { kind: 'parent_dashboard', childId: data.child_id };
    case 'day1_routine_reminder':
      // pkg/day1-reachability P2 reminder → pkg/next-day-handoff C1. Land the
      // parent straight in View-as-Child on this child's routine, the moment the
      // copy promised. child_id is attached by the fanout for this type.
      return { kind: 'child_preview', childId: data.child_id };
    case 'kid_engagement':
      return { kind: 'child_dashboard' };
    case 'teen_tasks_added':
      // pkg/teen-new-quests-push — a parent added new task(s); the teen push
      // invites them back to their own HQ to choose where to start. Same
      // open-only contract as kid_engagement (no proven kid-side tray
      // destination yet — opening the app lands a teen on their dashboard).
      return { kind: 'child_dashboard' };
    case 'reward_approved':
      return { kind: 'child_rewards' };
    default:
      return { kind: 'noop' };
  }
}

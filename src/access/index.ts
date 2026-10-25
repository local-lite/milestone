import { AccessGuard, defineAccessRules } from 'local-lite/access';
import { ChildRole } from '../types';

export interface AppAccessUser {
  id: string;
  email?: string;
  role: ChildRole;
}

/**
 * Access Control Policies for Kinder Milestone Tracker
 * Governs what Parents (Owners), Caregivers (Editors), and Pediatricians (Viewers) can do.
 */
export const appAccessPolicy = defineAccessRules<AppAccessUser>((rules, user) => {
  if (!user) {
    // Unauthenticated user
    return;
  }

  // 1. Owner (Parent / Primary Guardian): Full unrestricted management
  if (user.role === 'owner') {
    rules.can('manage', 'all');
    return;
  }

  // 2. Editor (Caregiver, Co-parent, Nanny):
  // Can read everything and log daily care (meds, milestones, growth, teeth, visits, symptoms).
  // CANNOT delete child profile or delete critical medical milestones/vaccines, CANNOT invite/remove shares.
  if (user.role === 'editor') {
    rules.can('read', 'all');
    rules.can(['create', 'update'], [
      'milestones',
      'vaccines',
      'medications',
      'growth',
      'teeth',
      'visits',
      'symptoms',
    ]);
    rules.cannot('delete', 'children');
    rules.cannot('manage', 'shares');
    rules.cannot('delete', ['milestones', 'vaccines']);
    return;
  }

  // 3. Viewer (Pediatrician, Grandparent, Family member):
  // Read-only access to clinical charts, growth, milestones, and vaccines.
  // Cannot modify or delete any child data.
  if (user.role === 'viewer') {
    rules.can('read', 'all');
    rules.cannot(['create', 'update', 'delete'], 'all');
  }
});

export { AccessGuard };

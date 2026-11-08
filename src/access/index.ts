import {
  createAccessControl,
  type AccessEvaluator,
} from 'native-access-control';
import type { ChildRole } from '../types';

export type AppResource =
  | 'children'
  | 'milestones'
  | 'vaccines'
  | 'medications'
  | 'growth'
  | 'teeth'
  | 'visits'
  | 'symptoms'
  | 'doctors';

export type AppAction = 'create' | 'read' | 'update' | 'delete' | 'manage';

export interface AppAccessContext {
  userId?: string;
  childId?: string;
  record?: any;
}

export type MilestoneAccessEvaluator = AccessEvaluator<
  ChildRole,
  AppResource,
  AppAction,
  AppAccessContext
>;

/**
 * Access Control Suite for Milestone Milestone Tracker
 * Built with native-access-control (zero-overhead, type-safe RBAC/ABAC).
 * Governs what Parents (Owners), Caregivers (Editors), and Pediatricians (Viewers) can do.
 */
export const accessControl = createAccessControl<
  ChildRole,
  AppResource,
  AppAction,
  AppAccessContext
>({
  policies: {
    // 1. Owner (Parent / Primary Guardian): Full unrestricted management
    owner: ['*'],

    // 2. Editor (Caregiver, Co-parent, Nanny):
    // Can read everything and log daily care (meds, milestones, growth, teeth, visits, symptoms).
    // CANNOT delete child profile or delete critical medical milestones/vaccines.
    editor: [
      '*:read',
      'milestones:create',
      'milestones:update',
      'vaccines:create',
      'vaccines:update',
      'medications:*',
      'growth:*',
      'teeth:*',
      'visits:*',
      'symptoms:*',
      'doctors:*',
      { action: 'delete', resource: 'children', effect: 'deny' },
      { action: 'delete', resource: 'milestones', effect: 'deny' },
      { action: 'delete', resource: 'vaccines', effect: 'deny' },
    ],

    // 3. Viewer (Pediatrician, Grandparent, Family member):
    // Read-only access to clinical charts, growth, milestones, and vaccines.
    // Cannot modify or delete any child data.
    viewer: ['*:read'],
  },

  // Role inheritance: Owner inherits editor permissions, editor inherits viewer permissions
  roleHierarchy: {
    owner: ['editor'],
    editor: ['viewer'],
  },

  // Owners automatically bypass all checks
  superRoles: ['owner'],
});

export const {
  AccessProvider,
  useAccess,
  Can,
  Cannot,
  Protect,
  createRoleGuard,
  scopeRecords,
  engine: accessEngine,
} = accessControl;

// Reusable role-specific guard components for screens and controls
export const OwnerOnly = createRoleGuard('owner');
export const EditorOrOwner = createRoleGuard(['owner', 'editor']);

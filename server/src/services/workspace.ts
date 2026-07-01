import { v4 as uuidv4 } from 'uuid';
import db from '../models/db';

export interface Workspace {
  id: string;
  name: string;
  description: string;
  owner_id: string;
  created_at: Date;
}

export interface WorkspaceMember {
  workspace_id: string;
  user_id: string;
  role: 'viewer' | 'editor' | 'executor' | 'admin';
}

export async function createWorkspace(name: string, description: string, ownerId: string): Promise<Workspace> {
  const id = uuidv4();
  
  const [workspace] = await db('workspaces')
    .insert({
      id,
      name,
      description,
      owner_id: ownerId,
    })
    .returning('*');
  
  await db('workspace_members').insert({
    workspace_id: id,
    user_id: ownerId,
    role: 'admin',
  });
  
  return workspace;
}

export async function getWorkspaceById(id: string): Promise<Workspace | null> {
  const workspace = await db('workspaces').where('id', id).first();
  return workspace || null;
}

export async function getWorkspacesByUserId(userId: string): Promise<Workspace[]> {
  const workspaces = await db('workspaces')
    .join('workspace_members', 'workspaces.id', 'workspace_members.workspace_id')
    .where('workspace_members.user_id', userId)
    .select('workspaces.*');
  
  return workspaces;
}

export async function addMemberToWorkspace(workspaceId: string, userId: string, role: string): Promise<void> {
  await db('workspace_members')
    .insert({
      workspace_id: workspaceId,
      user_id: userId,
      role,
    })
    .onConflict(['workspace_id', 'user_id'])
    .merge({ role });
}

export async function removeMemberFromWorkspace(workspaceId: string, userId: string): Promise<void> {
  await db('workspace_members')
    .where({ workspace_id: workspaceId, user_id: userId })
    .delete();
}

export async function updateMemberRole(workspaceId: string, userId: string, role: string): Promise<void> {
  await db('workspace_members')
    .where({ workspace_id: workspaceId, user_id: userId })
    .update({ role });
}

export async function getWorkspaceMembers(workspaceId: string): Promise<any[]> {
  const members = await db('workspace_members')
    .join('users', 'workspace_members.user_id', 'users.id')
    .where('workspace_members.workspace_id', workspaceId)
    .select('users.id', 'users.email', 'users.name', 'workspace_members.role');
  
  return members;
}

export async function getMemberRole(workspaceId: string, userId: string): Promise<string | null> {
  const member = await db('workspace_members')
    .where({ workspace_id: workspaceId, user_id: userId })
    .first();
  
  return member?.role || null;
}

export async function isWorkspaceOwner(workspaceId: string, userId: string): Promise<boolean> {
  const workspace = await db('workspaces')
    .where({ id: workspaceId, owner_id: userId })
    .first();
  
  return !!workspace;
}

export async function deleteWorkspace(id: string): Promise<void> {
  await db('workspaces').where('id', id).delete();
}

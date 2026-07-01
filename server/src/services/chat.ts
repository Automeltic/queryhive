import { v4 as uuidv4 } from 'uuid';
import db from '../models/db';

export interface ChatMessage {
  id: string;
  workspace_id: string;
  user_id: string;
  content: string;
  created_at: Date;
}

export interface ChatMessageWithUser extends ChatMessage {
  user_name: string;
  user_email: string;
}

export async function sendMessage(workspaceId: string, userId: string, content: string): Promise<ChatMessageWithUser> {
  const id = uuidv4();
  
  const [message] = await db('chat_messages')
    .insert({
      id,
      workspace_id: workspaceId,
      user_id: userId,
      content,
    })
    .returning('*');
  
  const user = await db('users').where('id', userId).first();
  
  return {
    ...message,
    user_name: user?.name || 'Unknown',
    user_email: user?.email || '',
  };
}

export async function getMessages(workspaceId: string, limit: number = 50, before?: string): Promise<ChatMessageWithUser[]> {
  let query = db('chat_messages')
    .join('users', 'chat_messages.user_id', 'users.id')
    .where('chat_messages.workspace_id', workspaceId)
    .select(
      'chat_messages.id',
      'chat_messages.workspace_id',
      'chat_messages.user_id',
      'chat_messages.content',
      'chat_messages.created_at',
      'users.name as user_name',
      'users.email as user_email'
    )
    .orderBy('chat_messages.created_at', 'desc')
    .limit(limit);
  
  if (before) {
    const beforeDate = new Date(before);
    query = query.where('chat_messages.created_at', '<', beforeDate);
  }
  
  const messages = await query;
  return messages.reverse();
}

export async function searchMessages(workspaceId: string, searchTerm: string, limit: number = 50): Promise<ChatMessageWithUser[]> {
  const messages = await db('chat_messages')
    .join('users', 'chat_messages.user_id', 'users.id')
    .where('chat_messages.workspace_id', workspaceId)
    .whereRaw('chat_messages.content ILIKE ?', [`%${searchTerm}%`])
    .select(
      'chat_messages.id',
      'chat_messages.workspace_id',
      'chat_messages.user_id',
      'chat_messages.content',
      'chat_messages.created_at',
      'users.name as user_name',
      'users.email as user_email'
    )
    .orderBy('chat_messages.created_at', 'desc')
    .limit(limit);
  
  return messages.reverse();
}

export async function deleteMessage(id: string): Promise<void> {
  await db('chat_messages').where('id', id).delete();
}

export async function getMessageById(id: string): Promise<ChatMessage | null> {
  const message = await db('chat_messages').where('id', id).first();
  return message || null;
}

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import db from '../models/db';

const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-change-me';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  password: string;
  created_at: Date;
  updated_at: Date;
}

export interface AuthPayload {
  token: string;
  user: Omit<User, 'password'>;
}

export async function createUser(email: string, password: string, name: string): Promise<Omit<User, 'password'>> {
  const hashedPassword = await bcrypt.hash(password, 12);
  const id = uuidv4();
  
  const [user] = await db('users')
    .insert({
      id,
      email,
      password: hashedPassword,
      name,
      role: 'user',
    })
    .returning(['id', 'email', 'name', 'role', 'created_at', 'updated_at']);
  
  return user;
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const user = await db('users').where('email', email).first();
  return user || null;
}

export async function findUserById(id: string): Promise<Omit<User, 'password'> | null> {
  const user = await db('users').where('id', id).first();
  if (!user) return null;
  const { password, ...userWithoutPassword } = user;
  return userWithoutPassword;
}

export async function validatePassword(user: User, password: string): Promise<boolean> {
  return bcrypt.compare(password, user.password);
}

export function generateToken(user: Omit<User, 'password'>): string {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: 60 * 60 * 24 * 7 }
  );
}

export async function login(email: string, password: string): Promise<AuthPayload> {
  const user = await findUserByEmail(email);
  if (!user) {
    throw new Error('Invalid credentials');
  }
  
  const isValid = await validatePassword(user, password);
  if (!isValid) {
    throw new Error('Invalid credentials');
  }
  
  const { password: _, ...userWithoutPassword } = user;
  const token = generateToken(userWithoutPassword);
  
  return { token, user: userWithoutPassword };
}

export async function signup(email: string, password: string, name: string): Promise<AuthPayload> {
  const existingUser = await findUserByEmail(email);
  if (existingUser) {
    throw new Error('Email already in use');
  }
  
  const user = await createUser(email, password, name);
  const token = generateToken(user);
  
  return { token, user };
}

export function verifyToken(token: string): { id: string; email: string; role: string } {
  return jwt.verify(token, JWT_SECRET) as { id: string; email: string; role: string };
}

export async function updateUserRole(userId: string, role: string): Promise<Omit<User, 'password'> | null> {
  const [user] = await db('users')
    .where('id', userId)
    .update({ role, updated_at: new Date() })
    .returning(['id', 'email', 'name', 'role', 'created_at', 'updated_at']);
  
  return user || null;
}

export async function getAllUsers(): Promise<Omit<User, 'password'>[]> {
  const users = await db('users').select('id', 'email', 'name', 'role', 'created_at', 'updated_at');
  return users;
}

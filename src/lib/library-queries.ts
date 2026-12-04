import { queryOptions } from '@tanstack/react-query';
import { libraryClient } from './library-client';
export const membersOptions = (userId: string) => queryOptions({
  queryKey: ['members', userId],
  queryFn: async () => { const { data, error } = await libraryClient.from('members').select('*').order('created_at', { ascending: false }); if (error) throw error; return data; },
});
export const loansOptions = (userId: string) => queryOptions({
  queryKey: ['loans', userId],
  queryFn: async () => { const { data, error } = await libraryClient.from('loans').select('*').order('created_at', { ascending: false }); if (error) throw error; return data; },
});
export const profileOptions = (userId: string) => queryOptions({
  queryKey: ['profile', userId],
  queryFn: async () => { const { data, error } = await libraryClient.from('profiles').select('*').eq('id', userId).maybeSingle(); if (error) throw error; return data; },
});

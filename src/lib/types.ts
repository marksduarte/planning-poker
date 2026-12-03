export type Role = 'dev' | 'qa' | 'sm';

export const ROLE_LABEL: Record<Role, string> = {
  dev: 'Dev',
  qa: 'QA',
  sm: 'Scrum Master',
};

export interface Participant {
  name: string;
  role: Role;
  joinedAt: number;
}

export type StoryStatus = 'pending' | 'voting' | 'estimated';

export interface Story {
  key?: string;
  title: string;
  link?: string;
  description?: string;
  order: number;
  status: StoryStatus;
  estimate?: string;
}

export interface CurrentRound {
  storyId?: string;
  revealed: boolean;
}

/** Formato da sala no Realtime Database em rooms/{roomId}. */
export interface RoomData {
  meta: { createdAt: number; smVotes: boolean };
  participants?: Record<string, Participant>;
  /** presence/{uid}/{connectionId} = true — removido automaticamente via onDisconnect. */
  presence?: Record<string, Record<string, true>>;
  stories?: Record<string, Story>;
  current?: CurrentRound;
  votes?: Record<string, string>;
}

export interface StoryWithId extends Story {
  id: string;
}

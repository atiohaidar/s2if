/**
 * Labels and status of the topic on screen. NoteHeader fills it, the menu shows it.
 */
export const topicHeader = $state<{
  status: 'done' | 'wip' | 'todo' | null;
  tags: string[];
}>({ status: null, tags: [] });

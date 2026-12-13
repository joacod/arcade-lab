import { getTarget, sceneResults, type TargetId, type Fact, type ItemId, type SceneId, type Speaker } from './content.ts';
import type { Run } from './game.ts';
import type { JournalEntry } from './journal.ts';

type Reply = { text: string; give?: ItemId; fact?: Fact } | { scene: SceneId };
interface TopicDefinition {
  id: string; label: string; reply: Reply;
  requires?: Fact[]; until?: Fact;
  alternate?: { until: Fact; label: string };
  variant?: { key: string; requires: Fact[]; reply: Reply; legacyPrefix?: string };
  children?: TopicDefinition[];
}
interface SpeakerDefinition {
  speaker: Speaker; greeting: string; confronted?: string; topics: TopicDefinition[];
}
export const speakers: Partial<Record<TargetId, SpeakerDefinition>> = {
  evelyn: { speaker: 'Evelyn',
    greeting: 'Please save my home, Mr. Wren. And try to save a little of its dignity.',
    topics: [
      { id: 'evelyn-case', label: 'What changed when the restoration began?',
        reply: { text: 'The portraits only began screaming after Vale repaired the service tubes. Oswald has been restless ever since. I should have listened to him.' } },
      { id: 'evelyn-family', label: 'Tell me about the housekeeper and her music box.',
        reply: { text: 'Brindle raised my grandmother. Death has done very little to diminish her standards. She still remembers the family, when the rest of her memories fail.' }, children: [
        { id: 'evelyn-photo', label: 'What does the photograph mean to her?',
          reply: { text: 'The photograph beside her music box shows my grandmother as a child. Brindle always kept it where the lamplight could reach it.' } },
        { id: 'evelyn-key', label: 'May I borrow the household cabinet key?',
          reply: { text: 'Of course. The winding key is in the kitchen cabinet. If that old music box comforts Mrs. Brindle, please wind it.', give: 'cabinetKey' } },
      ] },
    ],
  },
  vale: { speaker: 'Vale',
    greeting: 'The knight, Wren. Deal with the knight.',
    confronted: 'Please, Wren. Do not let it leave wearing my face.',
    topics: [
      { id: 'vale-case', label: 'What exactly did you hire me to remove?',
        reply: { text: 'Clear out the violent spirits. Particularly the knight. That chain is plainly part of some sinister ceremony.' },
        variant: { key: 'vale-case:confronted', requires: ['confronted'], legacyPrefix: 'I thought I would command it.',
          reply: { text: 'I thought I would command it. Please, Wren. Stop it before it learns to be me.' } } },
      { id: 'vale-voice', label: 'Was that your voice upstairs?',
        alternate: { until: 'voice', label: 'How do you explain the disturbances, Professor?' }, reply: { text: 'I assure you, there is a perfectly rational explanation. [The same words drift from upstairs. Vale has stopped speaking.]', fact: 'voice' } },
      { id: 'vale-mark', label: 'Your mark is on these new fittings.',
        requires: ['mark'], reply: { text: 'My restoration mark. Naturally. There are miles of service tubes here. Nothing supernatural about plumbing, Mr. Wren.' } },
      { id: 'confront', label: 'The screams are staged. The ghosts are guards.',
        requires: ['fraud', 'guardians'], until: 'confronted', reply: { scene: 'confrontation' } },
    ],
  },
  oswald: { speaker: 'Oswald',
    greeting: 'You stand before Sir Oswald Blackthorn. Kindly face the head, not the collar.',
    topics: [
      { id: 'oswald-chain', label: 'Why are you dragging that chain?',
        reply: { text: 'A protector should not have to explain his chain to a man paid to remove him. Find out what your employer has been doing below stairs.' } },
      { id: 'oswald-portrait', label: 'Can this portrait house a loose spirit?',
        reply: { text: 'Silver-lined portraits house little household echoes. Use your occupied lantern on the empty frame. No need to keep an innocent whisper in a bottle.' } },
      { id: 'oswald-ward', label: 'What is behind the bell door?',
        reply: { text: 'I guard that door. Ask the housekeeper what we were protecting, then read the keeper’s account. I will not let Vale’s hired exorcist pass.' },
        variant: { key: 'oswald-ward:confronted', requires: ['confronted'], legacyPrefix: 'The Guest is too strong for your lantern',
          reply: { text: 'The Guest is too strong for your lantern until the chain, chalk boundary and mirror are restored. Then draw it in, close the shutter and seal it with the fork. Secure the vessel in the bell housing.' } } },
    ],
  },
  brindle: { speaker: 'Brindle',
    greeting: 'Do mind the carpet. Floating is no excuse for bad manners.',
    topics: [
      { id: 'brindle-memory', label: 'What happened at the bell?',
        until: 'testimony', reply: { text: 'The music… and that photograph… I cannot quite hold myself together. A little light, Mr. Wren. A familiar tune.' },
        variant: { key: 'brindle-memory:ready', requires: ['music', 'photoLit'], reply: { scene: 'testimony' } } },
      { id: 'brindle-family', label: 'How long have you cared for the family?',
        reply: { text: 'I have been dead for sixty-three years, Mr. Wren. The dust is considerably older.' } },
    ],
  },
};
function flatten(list: TopicDefinition[]): TopicDefinition[] {
  return list.flatMap(topic => [topic, ...flatten(topic.children ?? [])]);
}
const people = Object.keys(speakers) as TargetId[];
const definitions = people.flatMap(person => flatten(speakers[person]!.topics));
export const greetingKey = (person: TargetId) => `greeting:${person}`;
const replies = definitions.flatMap(({ id, reply, variant }) => [
  { key: id, reply }, ...(variant ? [variant] : []),
]);
export const responseKeys = [...people.map(greetingKey), ...replies.map(r => r.key)];

export function answersConsistent(run: Run) {
  return replies.every(({ key, reply }) => {
    if (!run.asked.includes(key)) return true;
    if ('scene' in reply) return sceneResults[reply.scene].facts.every(f => run.facts.includes(f));
    return (!reply.give || run.inventory[reply.give] === 'inventory') && (!reply.fact || run.facts.includes(reply.fact));
  });
}
export function earlierGreetings(journal: readonly JournalEntry[]): string[] {
  return people.filter(person => journal.some(entry => entry.title === getTarget(person).name)).map(greetingKey);
}

/** Legacy transcripts distinguish changed answers by the recorded words, never current progress. */
export function earlierAnswers(journal: readonly JournalEntry[]): string[] {
  const answered = new Set<string>();
  for (const person of people) {
    for (const topic of flatten(speakers[person]!.topics)) {
      const prefix = `${getTarget(person).name} · `;
      const titles = [prefix + topic.label];
      if (topic.alternate) titles.push(prefix + topic.alternate.label);
      for (const entry of journal.filter(entry => titles.includes(entry.title))) {
        const variant = topic.variant;
        answered.add(variant?.legacyPrefix && entry.lines[0]?.text.startsWith(variant.legacyPrefix) ? variant.key : topic.id);
      }
    }
  }
  return [...answered];
}
function response(run: Run, topic: TopicDefinition) {
  if (topic.variant?.requires.every(f => run.facts.includes(f))) return topic.variant;
  return { key: topic.id, reply: topic.reply };
}
function available(run: Run, topic: TopicDefinition): boolean {
  if (topic.requires?.some(f => !run.facts.includes(f)) || topic.until && run.facts.includes(topic.until)) return false;
  return !run.asked.includes(response(run, topic).key) || !!topic.children?.some(child => available(run, child));
}
export function topics(run: Run, person: TargetId) {
  const parent = run.topicPath.at(-1);
  const choices = parent ? definitions.find(topic => topic.id === parent)?.children : speakers[person]?.topics;
  return (choices ?? []).filter(topic => available(run, topic)).map(topic => ({
    id: topic.id, children: topic.children, ...response(run, topic),
    label: topic.alternate && !run.facts.includes(topic.alternate.until) ? topic.alternate.label : topic.label,
  }));
}
/** Exhausted subtrees return to their parent while unfinished siblings remain reachable. */
export function returnToAvailableTopics(run: Run) {
  while (run.conversation && run.topicPath.length && !topics(run, run.conversation).length) run.topicPath.pop();
}
export function conversationErrors() {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const key of responseKeys) {
    if (!key.trim() || seen.has(key)) errors.push(`${key}: empty or duplicate response ID`);
    seen.add(key);
  }
  for (const topic of definitions) {
    if (!topic.label.trim() || topic.alternate && !topic.alternate.label.trim()) errors.push(`${topic.id}: missing question label`);
  }
  for (const { key, reply } of replies) {
    if ('text' in reply ? !reply.text.trim() : !Object.hasOwn(sceneResults, reply.scene)) errors.push(`${key}: missing reply`);
  }
  return errors;
}

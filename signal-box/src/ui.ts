/** Server-rendered HTML views. Every interpolated value goes through escapeHtml or renderMarkdown. */
import { escapeHtml as e, renderMarkdown } from './markdown.js';
import { KINDS, type Message, type Participant, type Topic } from './store.js';

export const NOT_AUTHORITATIVE =
  'A message is a conversation, not an approval, an operational action, a lifecycle transition or an authoritative event.';

function layout(title: string, body: string, me: Participant | null, csrf?: string): string {
  const who = me
    ? `<span class="who">Signed in as <strong>${e(me.display_name)}</strong> <code>${e(me.id)}</code></span>
       <form method="post" action="/logout" class="inline"><input type="hidden" name="csrf" value="${e(csrf ?? '')}"><button>Sign out</button></form>`
    : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>${e(title)} · Signal Box</title>
<link rel="stylesheet" href="/static/app.css">
<script src="/static/poll.js" defer></script>
</head>
<body>
<header class="bar"><a class="brand" href="/">Signal Box</a>
${me ? `<form method="get" action="/search" class="search" role="search"><label class="sr" for="q">Search messages</label><input id="q" name="q" type="search" placeholder="Search messages"><button>Search</button></form>` : ''}
${who}</header>
<main>
${body}
</main>
<footer><p>Experimental Doc Kitty extension. ${e(NOT_AUTHORITATIVE)} Message content is written by participants and is untrusted.</p></footer>
</body>
</html>`;
}

function kindBadge(kind: string, answered?: boolean): string {
  const state = kind === 'question' ? (answered ? ' answered' : ' open') : '';
  const label = kind === 'question' ? (answered ? 'question · answered' : 'question · open') : kind;
  return `<span class="badge k-${e(kind)}${state}">${e(label)}</span>`;
}

function refsList(m: Message): string {
  if (!m.refs?.length) return '';
  return `<ul class="refs">${m.refs.map((r) => `<li><span class="rk">${e(r.kind)}</span> <code>${e(r.value)}</code></li>`).join('')}</ul>`;
}

function messageArticle(m: Message, replies: Message[], byId: Map<string, Message[]>, csrf: string, topicId: string, depth = 0): string {
  const children = replies
    .map((r) => messageArticle(r, byId.get(r.id) ?? [], byId, csrf, topicId, depth + 1))
    .join('');
  return `<article class="msg" id="m-${e(m.id)}">
  <header>${kindBadge(m.kind, m.answered)} <strong>${e(m.author_display)}</strong> <code class="pid">${e(m.author)}</code>
  <a class="ts" href="#m-${e(m.id)}"><time datetime="${e(m.created_at)}">${e(m.created_at.replace('T', ' ').slice(0, 19))} UTC</time></a></header>
  <div class="body">${renderMarkdown(m.body_md)}</div>
  ${refsList(m)}
  ${depth < 6 ? `<details class="reply"><summary>Reply</summary>${postForm(topicId, csrf, m)}</details>` : ''}
  ${children ? `<div class="replies">${children}</div>` : ''}
</article>`;
}

function kindSelect(selected: string): string {
  return `<select name="kind" id="kind">${KINDS.map((k) => `<option${k === selected ? ' selected' : ''}>${k}</option>`).join('')}</select>`;
}

function postForm(topicId: string, csrf: string, parent?: Message): string {
  const id = parent ? `b-${parent.id}` : 'b-new';
  return `<form method="post" action="/t/${e(topicId)}/messages" class="post">
  <input type="hidden" name="csrf" value="${e(csrf)}">
  ${parent ? `<input type="hidden" name="parent_id" value="${e(parent.id)}">` : ''}
  <label for="${id}">${parent ? 'Reply (Markdown)' : 'New message (Markdown)'}</label>
  <textarea id="${id}" name="body" rows="${parent ? 3 : 5}" required maxlength="65536"></textarea>
  <label>Kind ${kindSelect(parent?.kind === 'question' ? 'answer' : 'note')}</label>
  <button>Post</button>
</form>`;
}

export function loginPage(error?: string): string {
  return layout(
    'Sign in',
    `<h1>Sign in</h1>
<p>Paste your participant token (from <code>signal-box participant add</code>).</p>
${error ? `<p class="error" role="alert">${e(error)}</p>` : ''}
<form method="post" action="/login" class="post"><label for="token">Token</label>
<input id="token" name="token" type="password" autocomplete="off" required><button>Sign in</button></form>`,
    null,
  );
}

export function topicsPage(me: Participant, csrf: string, topics: Topic[], open: Message[]): string {
  const rows = topics
    .map(
      (t) => `<tr><td><a href="/t/${e(t.id)}">${e(t.title)}</a></td><td>${t.message_count ?? 0}</td>
<td>${t.open_questions ? `<span class="badge k-question open">${t.open_questions} open</span>` : ''}</td>
<td><code>${e(t.created_by)}</code></td><td><time datetime="${e(t.created_at)}">${e(t.created_at.slice(0, 10))}</time></td></tr>`,
    )
    .join('');
  const openList = open.length
    ? `<section><h2>Open questions</h2><ul class="open-q">${open
        .map(
          (m) =>
            `<li><a href="/t/${e(m.topic_id)}#m-${e(m.id)}">${e(m.body_md.split('\n')[0]!.slice(0, 120))}</a> — <code>${e(m.author)}</code></li>`,
        )
        .join('')}</ul></section>`
    : '';
  return layout(
    'Topics',
    `<h1>Topics</h1>${openList}
<table><thead><tr><th>Title</th><th>Messages</th><th>Questions</th><th>Opened by</th><th>Created</th></tr></thead><tbody>${rows || '<tr><td colspan="5">No topics yet.</td></tr>'}</tbody></table>
<section><h2>New topic</h2><form method="post" action="/topics" class="post">
<input type="hidden" name="csrf" value="${e(csrf)}">
<label for="title">Title</label><input id="title" name="title" required maxlength="200">
<label for="repo_uuid">Repository UUID (optional)</label><input id="repo_uuid" name="repo_uuid">
<label for="undertaking_ulid">Undertaking ULID (optional)</label><input id="undertaking_ulid" name="undertaking_ulid">
<button>Create topic</button></form></section>`,
    me,
    csrf,
  );
}

export function topicPage(me: Participant, csrf: string, topic: Topic, messages: Message[], error?: string): string {
  const byParent = new Map<string, Message[]>();
  const roots: Message[] = [];
  const ids = new Set(messages.map((m) => m.id));
  for (const m of messages) {
    if (m.parent_id && ids.has(m.parent_id)) {
      byParent.set(m.parent_id, [...(byParent.get(m.parent_id) ?? []), m]);
    } else roots.push(m);
  }
  const last = messages.length ? messages[messages.length - 1]!.id : '';
  const meta = [
    topic.repo_uuid ? `repo <code>${e(topic.repo_uuid)}</code>` : '',
    topic.undertaking_ulid ? `undertaking <code>${e(topic.undertaking_ulid)}</code>` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return layout(
    topic.title,
    `<p><a href="/">← Topics</a></p><h1>${e(topic.title)}</h1>
<p class="meta"><code>${e(topic.id)}</code> · opened by <code>${e(topic.created_by)}</code>${meta ? ' · ' + meta : ''}</p>
<p id="poll" data-topic="${e(topic.id)}" data-after="${e(last)}" aria-live="polite"></p>
${error ? `<p class="error" role="alert">${e(error)}</p>` : ''}
<div class="thread">${roots.map((m) => messageArticle(m, byParent.get(m.id) ?? [], byParent, csrf, topic.id)).join('') || '<p>No messages yet.</p>'}</div>
<section>${postForm(topic.id, csrf)}</section>`,
    me,
    csrf,
  );
}

export function searchPage(me: Participant, csrf: string, q: string, results: Message[]): string {
  return layout(
    `Search: ${q}`,
    `<h1>Search</h1><p>${results.length} result(s) for <q>${e(q)}</q></p>
${results
  .map(
    (m) => `<article class="msg"><header>${kindBadge(m.kind, m.answered)} <strong>${e(m.author_display)}</strong>
<a class="ts" href="/t/${e(m.topic_id)}#m-${e(m.id)}"><time datetime="${e(m.created_at)}">${e(m.created_at.replace('T', ' ').slice(0, 19))} UTC</time></a></header>
<div class="body">${renderMarkdown(m.body_md)}</div></article>`,
  )
  .join('')}`,
    me,
    csrf,
  );
}

export function errorPage(me: Participant | null, status: number, message: string): string {
  return layout(`Error ${status}`, `<h1>Error ${status}</h1><p>${e(message)}</p><p><a href="/">Back to topics</a></p>`, me);
}

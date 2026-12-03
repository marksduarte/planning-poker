import { useState, type FormEvent } from 'react';
import { addStories, deleteStory, selectStory, swapOrder } from '../lib/firebase';
import { parseBulkStories } from '../lib/parse';
import { toCsv, toMarkdown, totalPoints } from '../lib/export';
import { copyText } from '../lib/clipboard';
import type { useDerived } from '../lib/useRoomState';
import type { StoryWithId } from '../lib/types';

type Derived = ReturnType<typeof useDerived>;

const STATUS_LABEL = { pending: 'pendente', voting: 'votando', estimated: 'estimada' } as const;

export default function StoriesPanel({ roomId, d }: { roomId: string; d: Derived }) {
  const { stories, iFacilitate, current } = d;
  const [mode, setMode] = useState<'none' | 'one' | 'bulk'>('none');
  const [copied, setCopied] = useState(false);
  const estimatedCount = stories.filter((s) => s.status === 'estimated').length;
  const nextOrder = stories.length ? stories[stories.length - 1].order + 1 : 0;

  function downloadCsv() {
    // BOM para o Excel reconhecer UTF-8 (acentos).
    const blob = new Blob(['﻿' + toCsv(stories)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `planning-poker-${roomId}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function copyMd() {
    if (await copyText(toMarkdown(stories, roomId))) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <aside className="panel stories">
      <div className="row between">
        <h2>Histórias</h2>
        <span className="muted small">{estimatedCount}/{stories.length} estimadas</span>
      </div>

      {stories.length === 0 && (
        <p className="muted small">
          {iFacilitate ? 'Nenhuma história ainda. Adicione abaixo.' : 'O facilitador ainda não adicionou histórias.'}
        </p>
      )}

      <ol className="story-list">
        {stories.map((s, i) => (
          <StoryItem
            key={s.id}
            s={s}
            active={s.id === current.storyId}
            canEdit={iFacilitate}
            onSelect={() => selectStory(roomId, stories, s.id)}
            onUp={i > 0 ? () => swapOrder(roomId, s, stories[i - 1]) : undefined}
            onDown={i < stories.length - 1 ? () => swapOrder(roomId, s, stories[i + 1]) : undefined}
            onDelete={() => {
              if (confirm(`Excluir “${s.title}”?`)) deleteStory(roomId, s.id, s.id === current.storyId);
            }}
          />
        ))}
      </ol>

      {iFacilitate && mode === 'none' && (
        <div className="row wrap">
          <button className="btn small" onClick={() => setMode('one')}>+ Adicionar</button>
          <button className="btn small ghost" onClick={() => setMode('bulk')}>Colar lista</button>
        </div>
      )}
      {iFacilitate && mode === 'one' && (
        <AddOne
          onCancel={() => setMode('none')}
          onAdd={async (item) => {
            await addStories(roomId, [item], nextOrder);
          }}
        />
      )}
      {iFacilitate && mode === 'bulk' && (
        <AddBulk
          onCancel={() => setMode('none')}
          onAdd={async (text) => {
            const items = parseBulkStories(text).map((s) => ({ ...s, title: s.title.slice(0, 300) }));
            if (items.length) await addStories(roomId, items, nextOrder);
            setMode('none');
          }}
        />
      )}

      {stories.length > 0 && (
        <div className="summary">
          <div className="row between">
            <span className="muted">Total estimado</span>
            <strong className="total">{totalPoints(stories).toLocaleString('pt-BR')} pts</strong>
          </div>
          <div className="row wrap">
            <button className="btn small ghost" onClick={downloadCsv}>Exportar CSV</button>
            <button className="btn small ghost" onClick={copyMd}>{copied ? 'Copiado!' : 'Copiar como Markdown'}</button>
          </div>
        </div>
      )}
    </aside>
  );
}

function StoryItem({
  s,
  active,
  canEdit,
  onSelect,
  onUp,
  onDown,
  onDelete,
}: {
  s: StoryWithId;
  active: boolean;
  canEdit: boolean;
  onSelect: () => void;
  onUp?: () => void;
  onDown?: () => void;
  onDelete: () => void;
}) {
  return (
    <li className={`story-item ${s.status} ${active ? 'active' : ''}`}>
      <button
        className="story-main"
        onClick={canEdit && !active ? onSelect : undefined}
        disabled={!canEdit || active}
        title={canEdit && !active ? (s.status === 'estimated' ? 'Votar de novo esta história' : 'Votar esta história') : undefined}
      >
        <span className="story-line">
          {s.key && <span className="story-key">{s.key}</span>}
          <span className="story-name">{s.title}</span>
        </span>
        <span className={`status ${s.status}`}>
          {s.status === 'estimated' ? s.estimate : STATUS_LABEL[s.status]}
        </span>
      </button>
      {canEdit && (
        <span className="story-actions">
          <button onClick={onUp} disabled={!onUp} aria-label="Mover para cima">↑</button>
          <button onClick={onDown} disabled={!onDown} aria-label="Mover para baixo">↓</button>
          <button onClick={onDelete} aria-label="Excluir">🗑</button>
        </span>
      )}
    </li>
  );
}

function AddOne({
  onAdd,
  onCancel,
}: {
  onAdd: (item: { key?: string; title: string; link?: string; description?: string }) => Promise<void>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState('');
  const [key, setKey] = useState('');
  const [link, setLink] = useState('');
  const [description, setDescription] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const validLink = /^https?:\/\//i.test(link.trim()) ? link.trim() : undefined;
    await onAdd({
      title: title.trim(),
      key: key.trim().toUpperCase() || undefined,
      link: validLink,
      description: description.trim() || undefined,
    });
    setTitle('');
    setKey('');
    setLink('');
    setDescription('');
  }

  return (
    <form className="stack add-form" onSubmit={submit}>
      <div className="row">
        <input placeholder="Chave (opcional)" value={key} onChange={(e) => setKey(e.target.value)} maxLength={40} className="key-input" />
        <input placeholder="Título da história *" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={300} autoFocus required />
      </div>
      <input placeholder="Link (opcional) https://…" value={link} onChange={(e) => setLink(e.target.value)} maxLength={500} type="url" />
      <textarea placeholder="Descrição curta (opcional)" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} rows={2} />
      <div className="row end">
        <button type="button" className="btn ghost small" onClick={onCancel}>Fechar</button>
        <button className="btn primary small" disabled={!title.trim()}>Adicionar</button>
      </div>
    </form>
  );
}

function AddBulk({ onAdd, onCancel }: { onAdd: (text: string) => Promise<void>; onCancel: () => void }) {
  const [text, setText] = useState('');
  const count = parseBulkStories(text).length;
  return (
    <form
      className="stack add-form"
      onSubmit={(e) => {
        e.preventDefault();
        onAdd(text);
      }}
    >
      <textarea
        rows={6}
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={'Uma história por linha. Ex.:\nPROJ-101 Login com SSO\nPROJ-102 Exportar relatório\nAjustar layout do checkout'}
      />
      <div className="row end">
        <button type="button" className="btn ghost small" onClick={onCancel}>Cancelar</button>
        <button className="btn primary small" disabled={count === 0}>
          Adicionar {count || ''} {count === 1 ? 'história' : 'histórias'}
        </button>
      </div>
    </form>
  );
}

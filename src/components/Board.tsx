import { useEffect, useMemo, useState } from 'react';
import {
  castVote,
  removeParticipant,
  reveal,
  revote,
  selectStory,
  setEstimate,
  setSmVotes,
} from '../lib/firebase';
import { computeStats, formatNumber, NUMERIC_CARDS, SCALE, type Card } from '../lib/scale';
import { ROLE_LABEL } from '../lib/types';
import type { useDerived } from '../lib/useRoomState';

type Derived = ReturnType<typeof useDerived>;

interface Props {
  roomId: string;
  uid: string;
  d: Derived;
}

export default function Board({ roomId, uid, d }: Props) {
  const { current, currentStory, seats, iFacilitate, iVote, myVote, voters, votedCount } = d;
  const revealed = current.revealed && !!currentStory;
  const stats = useMemo(() => computeStats(d.countedVotes), [d.countedVotes]);
  const allVoted = voters.length > 0 && votedCount === voters.length;
  const nextPending = d.stories.find((s) => s.status === 'pending' && s.id !== currentStory?.id);

  return (
    <main className="board">
      <section className="panel story-card">
        {currentStory ? (
          <>
            <div className="row between">
              <p className="eyebrow">
                {currentStory.status === 'estimated' ? 'Estimada' : 'Em votação'}
                {currentStory.key && <> · {currentStory.key}</>}
              </p>
              {currentStory.status === 'estimated' && (
                <span className="estimate-badge">{currentStory.estimate}</span>
              )}
            </div>
            <h1 className="story-title">{currentStory.title}</h1>
            {currentStory.description && <p className="story-desc">{currentStory.description}</p>}
            {currentStory.link && (
              <a href={currentStory.link} target="_blank" rel="noreferrer noopener" className="story-link">
                Abrir no rastreador ↗
              </a>
            )}
          </>
        ) : (
          <div className="empty">
            <h1 className="story-title">Nenhuma história em votação</h1>
            <p className="muted">
              {iFacilitate
                ? d.stories.length
                  ? 'Escolha uma história na lista para começar.'
                  : 'Adicione as histórias da sprint na lista para começar.'
                : 'Aguarde o facilitador escolher uma história.'}
            </p>
            {iFacilitate && nextPending && (
              <button className="btn primary" onClick={() => selectStory(roomId, d.stories, nextPending.id)}>
                Começar por “{nextPending.title}”
              </button>
            )}
          </div>
        )}
      </section>

      <section className="table" aria-label="Participantes">
        {seats.map((s) => {
          const isMin = revealed && stats.divergent && s.vote === stats.minCard;
          const isMax = revealed && stats.divergent && s.vote === stats.maxCard;
          return (
            <div key={s.uid} className={`seat ${s.uid === uid ? 'self' : ''}`}>
              <div
                className={[
                  'card-slot',
                  !s.voter ? 'facilitator' : revealed && s.vote ? 'face' : s.vote ? 'back' : 'empty',
                  isMin || isMax ? 'outlier' : '',
                ].join(' ')}
              >
                {!s.voter ? '🎯' : revealed && s.vote ? s.vote : ''}
              </div>
              <div className="seat-name" title={s.name}>{s.name}</div>
              <div className="seat-meta">
                <span className={`role-tag ${s.role}`}>{ROLE_LABEL[s.role]}</span>
                {s.voter && currentStory && !revealed && (
                  <span className="muted small">{s.vote ? 'votou' : 'pensando…'}</span>
                )}
                {isMin && <span className="outlier-tag">menor</span>}
                {isMax && <span className="outlier-tag">maior</span>}
              </div>
              {iFacilitate && s.uid !== uid && (
                <button
                  className="remove"
                  title={`Remover ${s.name} da sala`}
                  aria-label={`Remover ${s.name} da sala`}
                  onClick={() => {
                    if (confirm(`Remover ${s.name} da sala?`)) removeParticipant(roomId, s.uid);
                  }}
                >
                  ×
                </button>
              )}
            </div>
          );
        })}
      </section>

      {currentStory && iFacilitate && (
        <FacilitatorControls
          roomId={roomId}
          d={d}
          revealed={revealed}
          allVoted={allVoted}
          suggestion={stats.suggestion}
          nextPendingId={nextPending?.id}
        />
      )}

      {revealed && <Results stats={stats} seats={seats} />}

      {currentStory && iVote && !revealed && (
        <section className="hand" aria-label="Suas cartas">
          <p className="muted small">{myVote ? 'Clique de novo para retirar o voto.' : 'Escolha sua carta'}</p>
          <div className="cards">
            {SCALE.map((c) => (
              <button
                key={c}
                className={`poker-card ${myVote === c ? 'selected' : ''}`}
                aria-pressed={myVote === c}
                onClick={() => castVote(roomId, uid, myVote === c ? null : c)}
              >
                {c}
              </button>
            ))}
          </div>
        </section>
      )}

      {currentStory && revealed && iVote && !iFacilitate && (
        <p className="muted center small">Votos revelados. Para mudar seu voto, o facilitador precisa abrir uma nova votação.</p>
      )}

      {iFacilitate && (
        <label className="toggle">
          <input type="checkbox" checked={d.smVotes} onChange={(e) => setSmVotes(roomId, e.target.checked)} />
          Scrum Master também vota
        </label>
      )}
    </main>
  );
}

function FacilitatorControls({
  roomId,
  d,
  revealed,
  allVoted,
  suggestion,
  nextPendingId,
}: {
  roomId: string;
  d: Derived;
  revealed: boolean;
  allVoted: boolean;
  suggestion: Card | null;
  nextPendingId?: string;
}) {
  const story = d.currentStory!;
  const [pick, setPick] = useState<Card | null>(suggestion);

  // Atualiza a sugestão pré-selecionada a cada nova revelação.
  useEffect(() => {
    setPick(story.status === 'estimated' ? ((story.estimate as Card) ?? suggestion) : suggestion);
  }, [revealed, suggestion, story.id, story.status, story.estimate]);

  if (!revealed) {
    return (
      <section className="controls">
        <button
          className={`btn primary ${allVoted ? 'pulse' : ''}`}
          onClick={() => reveal(roomId)}
          disabled={d.votedCount === 0}
        >
          Revelar votos ({d.votedCount}/{d.voters.length})
        </button>
        {d.votedCount > 0 && (
          <button className="btn ghost" onClick={() => revote(roomId, story.id)}>Limpar votos</button>
        )}
      </section>
    );
  }

  const estimated = story.status === 'estimated';
  return (
    <section className="controls column">
      <div className="estimate-picker">
        <span className="muted small">Estimativa final{suggestion && !estimated ? ' (sugestão: mediana)' : ''}</span>
        <div className="cards compact">
          {[...NUMERIC_CARDS, '?' as Card].map((c) => (
            <button
              key={c}
              className={`poker-card small ${pick === c ? 'selected' : ''}`}
              aria-pressed={pick === c}
              onClick={() => setPick(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      <div className="row center wrap">
        <button className="btn ghost" onClick={() => revote(roomId, story.id)}>Votar de novo</button>
        <button
          className="btn primary"
          disabled={!pick || (estimated && pick === story.estimate)}
          onClick={() => pick && setEstimate(roomId, story.id, pick)}
        >
          {estimated ? 'Atualizar estimativa' : `Registrar ${pick ?? ''}`}
        </button>
        {estimated && nextPendingId && (
          <button className="btn primary" onClick={() => selectStory(roomId, d.stories, nextPendingId)}>
            Próxima história →
          </button>
        )}
        {estimated && !nextPendingId && <span className="muted small">Todas as histórias foram estimadas 🎉</span>}
      </div>
    </section>
  );
}

function Results({ stats, seats }: { stats: ReturnType<typeof computeStats>; seats: Derived['seats'] }) {
  if (stats.total === 0) {
    return <section className="panel results"><p className="muted">Ninguém votou nesta rodada.</p></section>;
  }
  const max = Math.max(...stats.distribution.map((x) => x.count));
  const namesFor = (card: Card | null) =>
    seats.filter((s) => s.voter && s.vote === card).map((s) => s.name).join(', ');

  return (
    <section className="panel results" aria-label="Resultado">
      <div className="stats">
        <div><span className="muted small">Média</span><strong>{formatNumber(stats.mean)}</strong></div>
        <div><span className="muted small">Mediana</span><strong>{formatNumber(stats.median)}</strong></div>
        <div><span className="muted small">Votos</span><strong>{stats.total}</strong></div>
      </div>

      {stats.consensus && <p className="banner good">Consenso! Todos votaram {stats.distribution[0].card}.</p>}
      {stats.divergent && (
        <p className="banner warn">
          Divergência alta: <strong>{namesFor(stats.minCard)}</strong> ({stats.minCard}) e{' '}
          <strong>{namesFor(stats.maxCard)}</strong> ({stats.maxCard}), expliquem o raciocínio de vocês.
        </p>
      )}

      <ul className="bars">
        {stats.distribution.map(({ card, count }) => (
          <li key={card}>
            <span className="bar-label">{card}</span>
            <span className="bar-track">
              <span className="bar-fill" style={{ width: `${(count / max) * 100}%` }} />
            </span>
            <span className="bar-count">{count}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

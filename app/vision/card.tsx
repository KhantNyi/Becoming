'use client';
import { SessionSummary } from '../sessions/stats';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { achieve, board, day, uid, type Vision, type VisionOptions } from '../../lib/model';
import { Photo, allowed, validatePhoto } from '../notes/memory';
import { Icon } from '../ui';
import { useBecoming } from '../state';

const sizes = { small: 'Small', tall: 'Tall', wide: 'Wide' };
const tones = { butter: 'Butter', sage: 'Sage', peach: 'Peach', sky: 'Sky' };

export function VisionEditor({ item }: { item?: Vision }) {
  const { db, busy, note, tell, close } = useBecoming();
  const [image, setImage] = useState<{ key: string; file?: File } | null>(
    item?.photos[0] ? { key: item.photos[0] } : null,
  );
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [remove, confirm] = useState(false);
  async function choose(file?: File) {
    if (!file) return;
    setError('');
    setWorking(true);
    try {
      await validatePhoto(file);
      setImage({ key: uid(), file });
    } catch {
      setError('Choose a valid JPG, PNG, WebP, AVIF or GIF up to 15 MB.');
    } finally {
      setWorking(false);
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (working || busy || remove) return;
    const form = new FormData(e.currentTarget);
    const title = String(form.get('title')).trim();
    if (!title && !image) return setError('Add a photo or a few words.');
    const now = Date.now();
    const value: Vision = {
      id: item?.id ?? uid(),
      day: item?.day ?? day(),
      createdAt: item?.createdAt ?? now,
      updatedAt: now,
      title,
      body: '',
      photos: image ? [image.key] : [],
      vision: {
        tracker: String(form.get('tracker')),
        tone: (form.get('tone') as VisionOptions['tone']) || item?.vision.tone || 'butter',
        size: form.get('size') as VisionOptions['size'],
      },
    };
    const files = image?.file ? new Map([[image.key, image.file]]) : undefined;
    if (await note(value.id, value, files)) {
      close();
      tell(item ? 'Vision updated' : 'Added to your board');
    }
  }
  async function erase() {
    if (item && (await note(item.id, null))) {
      close();
      tell('Vision deleted');
    }
  }
  return (
    <form className="vision-editor" onSubmit={submit}>
      {image && (
        <div className="vision-preview">
          <Photo key={image.key} id={image.key} draft={image.file} alt="Vision preview" />
          <button
            type="button"
            className="circle"
            aria-label="Remove photo"
            onClick={() => setImage(null)}
          >
            <Icon name="close" />
          </button>
        </div>
      )}
      <label className="attach">
        <Icon name="camera" /> {image ? 'Replace photo' : 'Add photo'}
        <input
          type="file"
          name="image"
          accept={allowed.join(',')}
          disabled={busy || working}
          onChange={(e) => {
            choose(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </label>
      <label>
        {image ? 'Caption (optional)' : 'Your vision'}
        <textarea
          name="title"
          placeholder="Something you want to make room for…"
          maxLength={120}
          defaultValue={item?.title}
        />
      </label>
      <label>
        Link a goal (optional)
        <select name="tracker" defaultValue={item?.vision.tracker ?? ''}>
          <option value="">No linked goal</option>
          {db.trackers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="vision-options">
        <legend>Card size</legend>
        {Object.entries(sizes).map(([key, label]) => (
          <label key={key}>
            <input
              type="radio"
              name="size"
              value={key}
              defaultChecked={key === (item?.vision.size ?? (board(db).length ? 'small' : 'wide'))}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <fieldset className="vision-options" hidden={!!image}>
        <legend>Paper</legend>
        {Object.entries(tones).map(([key, label]) => (
          <label key={key} data-tone={key}>
            <input
              type="radio"
              name="tone"
              value={key}
              defaultChecked={key === (item?.vision.tone ?? 'butter')}
            />
            {label}
          </label>
        ))}
      </fieldset>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!remove && (
        <button type="submit" className="primary full" disabled={busy || working}>
          {working ? 'Checking photo…' : busy ? 'Saving…' : 'Save vision'}
        </button>
      )}
      {item &&
        (remove ? (
          <div className="vision-remove">
            <p>Delete this vision and its photo permanently?</p>
            <button className="danger full" type="button" onClick={erase} disabled={busy}>
              Delete permanently
            </button>
            <button className="link full" type="button" onClick={() => confirm(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button
            className="danger full"
            type="button"
            disabled={busy || working}
            onClick={() => confirm(true)}
          >
            Delete vision
          </button>
        ))}
    </form>
  );
}

function Details({ item }: { item: Vision }) {
  const { db, save, note, tell, modal, close, busy } = useBecoming();
  const router = useRouter();
  const goal = db.trackers.find((t) => t.id === item.vision.tracker);
  const pinned = db.prefs.pinnedVision === item.id;
  async function pin() {
    if (await save({ ...db, prefs: { ...db.prefs, pinnedVision: pinned ? '' : item.id } })) {
      close();
      tell(pinned ? 'Removed from Home' : 'Pinned to Home');
    }
  }
  async function complete() {
    if (await note(item.id, achieve(item, db.garden.length - 1))) {
      close();
      tell('Moved to Memories', () => note(item.id, item));
    }
  }
  return (
    <div className="vision-detail viewer">
      {item.photos[0] && <Photo id={item.photos[0]} alt={item.title || 'Vision photo'} />}
      {item.title && <h3>{item.title}</h3>}
      {goal && (
        <button
          type="button"
          className="secondary full"
          onClick={() => {
            close();
            router.push('/tracker/' + goal.id);
          }}
        >
          <Icon name="chain" size={17} />
          {goal.name}
          <Icon name="arrow" size={15} />
        </button>
      )}
      {goal && <SessionSummary logs={db.logs.filter((l) => l.tracker === goal.id)} />}
      <div className="vision-tools">
        <button
          className="link"
          disabled={busy}
          onClick={() => modal('Edit vision', <VisionEditor item={item} />)}
        >
          <Icon name="pencil" size={18} />
          Edit vision
        </button>
        <button className="link" disabled={busy} onClick={pin}>
          <Icon name="pin" size={18} />
          {pinned ? 'Unpin from Home' : 'Pin to Home'}
        </button>
      </div>
      <button disabled={busy} className="primary full" onClick={complete}>
        <Icon name="check" size={18} />
        Mark achieved
      </button>
      <small>Moves this card to Memories with today’s date.</small>
    </div>
  );
}

export function VisionCard({
  item,
  home = false,
  choose,
  selected,
}: {
  item: Vision;
  home?: boolean;
  choose?: () => void;
  selected?: boolean;
}) {
  const { db, modal } = useBecoming();
  const photo = item.photos[0];
  const goal = db.trackers.find((t) => t.id === item.vision.tracker);
  const pinned = db.prefs.pinnedVision === item.id;
  return (
    <button
      className={'vision-card ' + (photo ? 'vision-photo' : 'vision-paper')}
      data-tone={item.vision.tone}
      data-size={home ? 'wide' : item.vision.size}
      aria-pressed={choose ? selected : undefined}
      aria-label={item.title || 'Photo vision'}
      onClick={choose ?? (() => modal('Vision', <Details item={item} />))}
    >
      {photo ? (
        <Photo id={photo} key={photo} alt="" />
      ) : (
        <span className="paper-star" aria-hidden>
          ✧
        </span>
      )}
      {pinned && (
        <span className="vision-pin">
          <Icon name="pin" size={16} />
        </span>
      )}
      {item.title && <span className="vision-caption">{item.title}</span>}
      {goal && (
        <span className="vision-link">
          <Icon name="chain" size={14} />
          <span>{goal.name}</span>
        </span>
      )}
    </button>
  );
}

export function PinnedVision() {
  const { db } = useBecoming();
  if (!db.prefs.pinnedVision) return null;
  const item = board(db).find((n) => n.id === db.prefs.pinnedVision);
  return item ? (
    <div className="vision-home">
      <VisionCard item={item} home />
    </div>
  ) : null;
}

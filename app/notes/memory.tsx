'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { day, fmt, time, uid, type Memory } from '../../lib/model';
import { useBecoming } from '../state';
import { Icon } from '../ui';

export function Photo({ id, draft, alt }: { id: string; draft?: Blob; alt: string }) {
  const { repo } = useBecoming();
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const el = image.current!;
    let url = '',
      closed = false;
    const observer = new IntersectionObserver(
      async (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        try {
          const blob = draft || (await repo.photo(id));
          if (!blob) throw Error();
          if (!closed) el.src = url = URL.createObjectURL(blob);
        } catch {
          if (!closed) el.alt = 'Photo unavailable';
        }
      },
      { rootMargin: '250px' },
    );
    observer.observe(el);
    return () => {
      closed = true;
      observer.disconnect();
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, repo, draft]);
  return <img alt={alt} ref={image} />;
}

export function useNote() {
  const { db, note, tell, close, play } = useBecoming();
  return async (
    fields: Pick<Memory, 'title' | 'body' | 'photos' | 'quote' | 'week'>,
    existing?: Memory,
    files?: Map<string, Blob>,
  ) => {
    const item = {
      ...(existing || { id: uid(), day: day(), createdAt: Date.now(), cycle: db.garden.length - 1 }),
      ...fields,
      updatedAt: Date.now(),
    };
    if (!(await note(item.id, item, files))) return false;
    close();
    play(7);
    tell(existing ? 'Note updated' : 'Saved to Memories');
    return true;
  };
}
export const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
export async function validatePhoto(image: File) {
  if (!allowed.includes(image.type) || image.size > 15 * 1024 * 1024) throw Error();
  const img = new Image(),
    url = URL.createObjectURL(image);
  try {
    img.src = url;
    await img.decode();
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function NoteEditor({
  item,
  week,
  heading,
}: {
  item?: Memory;
  week?: string;
  heading?: string;
}) {
  const { today, busy, repo, note, close, tell, email } = useBecoming(),
    write = useNote();
  const [photos, setPhotos] = useState(item?.photos || []);
  const [working, setWorking] = useState(false),
    [error, setError] = useState('');
  const files = useRef(new Map<string, Blob>());
  async function attach(input: HTMLInputElement) {
    const batch = Array.from(input.files || []);
    input.value = '';
    if (batch.length + photos.length > 8) return setError('Choose up to 8 photos.');
    setWorking(true);
    setError('');
    try {
      const validated = new Map<string, Blob>();
      for (const image of batch) {
        await validatePhoto(image);
        validated.set(uid(), image);
      }
      for (const [id, image] of validated) files.current.set(id, image);
      setPhotos((old) => [...old, ...validated.keys()]);
    } catch {
      setError('Choose valid JPG, PNG, WebP, AVIF or GIF images up to 15 MB each.');
    } finally {
      setWorking(false);
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const title = String(form.get('title')).trim(),
      body = String(form.get('body')).trim();
    if (!title && !body && !photos.length) return setError('Add a photo or a few words.');
    if (!working) await write({ title, body, photos, ...(week ? { week } : {}) }, item, files.current);
  }
  async function remove(old: Memory) {
    setWorking(true);
    const backup = new Map<string, Blob>();
    try {
      for (const key of old.photos) {
        const file = await repo.photo(key);
        if (!file) throw Error();
        backup.set(key, file);
      }
      if (await note(old.id, null)) {
        close();
        tell('Note deleted', () => note(old.id, old, backup));
      }
    } catch {
      setError('Could not load the photos for undo. Try again.');
    } finally {
      setWorking(false);
    }
  }
  return (
    <form id="noteForm" onSubmit={submit}>
      <time>
        {fmt(item?.day || today, true)}
        {item?.createdAt ? ' · ' + time(item.createdAt) : ''}
      </time>
      <input
        name="title"
        placeholder="Title (optional)"
        aria-label="Note title"
        maxLength={120}
        defaultValue={item?.title ?? heading}
      />
      <textarea
        name="body"
        aria-label="Note"
        placeholder={week ? 'What would you like to take into next week?' : 'What’s on your mind?'}
        maxLength={30000}
        defaultValue={item?.body}
      />
      <div id="previews">
        {photos.map((key, i) => (
          <div key={key}>
            <Photo id={key} draft={files.current.get(key)} alt={'Photo ' + (i + 1)} />
            <button
              type="button"
              className="circle"
              disabled={busy || working}
              data-action="unattach"
              aria-label={'Remove photo ' + (i + 1)}
              onClick={() => {
                files.current.delete(key);
                setPhotos(photos.filter((k) => k !== key));
              }}
            >
              <Icon name="close" size={16} />
            </button>
          </div>
        ))}
      </div>
      <label className="attach">
        <Icon name="camera" />
        Add photos
        <input
          type="file"
          accept={allowed.join(',')}
          multiple
          id="photos"
          disabled={busy || working}
          onChange={(e) => attach(e.currentTarget)}
        />
      </label>
      <small>
        Up to 8 photos · 15 MB each · {email ? 'Saved to your account' : 'Cleared on exit or refresh'}
      </small>
      <p className="error" role="alert">
        {error}
      </p>
      <button className="primary full" type="submit" disabled={busy || working}>
        {busy ? 'Saving…' : 'Save note'}
      </button>
      {item && (
        <button
          type="button"
          className="danger full"
          disabled={busy || working}
          data-action="delnote"
          onClick={() => remove(item)}
        >
          Delete note
        </button>
      )}
    </form>
  );
}
function Gallery({ item: n }: { item: Memory }) {
  const { modal } = useBecoming();
  const [i, setIndex] = useState(0),
    count = n.photos.length;
  return (
    <div className="viewer">
      <Photo key={n.photos[i]} id={n.photos[i]} alt={n.title || 'Memory ' + (i + 1)} />
      <div className="head">
        {count > 1 && (
          <div className="row">
            <button
              className="circle"
              aria-label="Previous photo"
              onClick={() => setIndex((i + count - 1) % count)}
            >
              <Icon name="back" />
            </button>
            <span id="slide">
              {i + 1} / {count}
            </span>
            <button
              className="circle"
              data-action="next-photo"
              aria-label="Next photo"
              onClick={() => setIndex((i + 1) % count)}
            >
              <Icon name="arrow" />
            </button>
          </div>
        )}
        <button
          className="link"
          data-action="note"
          onClick={() => modal('Edit note', <NoteEditor item={n} />)}
        >
          <Icon name="pencil" size={17} />
          Edit note
        </button>
      </div>
      <h3>{n.title}</h3>
      <p>{n.body}</p>
    </div>
  );
}
export function NoteCard({ item: n }: { item: Memory }) {
  const { modal } = useBecoming(),
    photos = n.photos;
  const [first, ...rest] = n.body.split('\n'),
    title = n.title || first || 'Photo memory',
    caption = n.title ? n.body : rest.join(' ');
  return (
    <button
      className={'note ' + (photos.length ? 'photo-note' : '')}
      data-action={photos.length ? 'memory' : 'note'}
      data-id={n.id}
      onClick={() =>
        photos.length
          ? modal(fmt(n.day, true), <Gallery item={n} />)
          : modal('Edit note', <NoteEditor item={n} />)
      }
    >
      {photos.length > 0 && (
        <span className="cover">
          <Photo id={photos[0]} alt={title} />
          {photos.length > 1 && <em>{photos.length} photos</em>}
        </span>
      )}
      <span className="note-copy">
        <strong>{title}</strong>
        {caption && <small>{caption}</small>}
        <time dateTime={n.day}>
          {fmt(n.day, true)}
          {n.createdAt ? ' · ' + time(n.createdAt) : ''}
        </time>
      </span>
    </button>
  );
}

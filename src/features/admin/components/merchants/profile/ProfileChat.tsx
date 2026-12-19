import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  MoreHorizontal,
  Paperclip,
  Smile,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/features/auth';
import storeMark from '@/assets/images/merchant/store-mark.png';
import { MerchantListButton } from '../MerchantListControls';
import { ChannelIcon, ProfileBadge } from './ProfilePrimitives';
import { profileMessages, profileNotes } from '../../../data/merchant-profile';
import type { ProfileMessage } from '../../../types/merchant-profile';

export function ProfileChat({
  notes,
  onTab,
  merchantName,
  onUnavailable,
  reference,
}: {
  reference?: {
    name: string;
    portrait: string;
    description: string;
    regionLabel: string;
    messages: ProfileMessage[];
    notes: ProfileMessage[];
  };
  notes: boolean;
  onTab: (notes: boolean) => void;
  merchantName: string;
  onUnavailable: (title: string) => void;
}) {
  const { user } = useAuth();
  const [messages, setMessages] = useState(
    reference?.messages ?? profileMessages,
  );
  const [internalNotes, setNotes] = useState(reference?.notes ?? profileNotes);
  const [message, setMessage] = useState('');
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState('');
  const textarea = useRef<HTMLTextAreaElement>(null);
  const conversation = useRef<HTMLDivElement>(null);
  const previousCount = useRef(messages.length + internalNotes.length);
  const count = messages.length + internalNotes.length;
  useEffect(() => {
    if (count > previousCount.current && conversation.current)
      conversation.current.scrollTop = conversation.current.scrollHeight;
    previousCount.current = count;
  }, [count]);
  const value = notes ? note : message;
  const update = notes ? setNote : setMessage;
  const send = () => {
    if (!value.trim()) return;
    const item: ProfileMessage = {
      id: crypto.randomUUID(),
      author: `${user?.email ?? 'Verified administrator'} · Admin`,
      text: value.trim(),
      time: 'Just now · local sample',
      outgoing: !notes,
    };
    if (notes) setNotes((current) => [...current, item]);
    else setMessages((current) => [...current, item]);
    update('');
    setNotice(
      notes
        ? 'Sample note added locally. Nothing was saved to the server.'
        : 'Sample reply added locally. No message was sent.',
    );
    textarea.current?.focus();
  };
  return (
    <section
      className="amp-chat"
      aria-label={reference?.regionLabel ?? 'Merchant conversation'}
      data-notes={notes}
    >
      <header>
        <img src={reference?.portrait ?? storeMark} alt="" />
        <div>
          <h2>{reference?.name ?? 'Emma Wilson'}</h2>
          <p>
            {reference?.description ??
              `${merchantName} · Account #ACC-B829-014`}
          </p>
        </div>
        <ProfileBadge tone="green">● Open</ProfileBadge>
        <button
          type="button"
          className="aml-icon-button"
          aria-label="Conversation actions"
          onClick={() => onUnavailable('Conversation actions')}
        >
          <MoreHorizontal size={22} />
        </button>
      </header>
      <nav className="amp-tabs amp-chat-tabs" aria-label="Conversation">
        <button
          type="button"
          aria-current={!notes ? 'page' : undefined}
          onClick={() => onTab(false)}
        >
          Messages
        </button>
        <button
          type="button"
          aria-current={notes ? 'page' : undefined}
          onClick={() => onTab(true)}
        >
          Internal Notes
        </button>
      </nav>
      <div
        ref={conversation}
        className="amp-messages"
        role="region"
        aria-label={notes ? 'Internal notes' : 'Sample messages'}
        tabIndex={0}
      >
        {(notes ? internalNotes : messages).map((item) => (
          <article
            key={item.id}
            className="amp-message"
            data-outgoing={item.outgoing}
          >
            <h3>
              {!notes && !item.outgoing && <ChannelIcon channel="Instagram" />}
              {item.author}
              {!notes && item.outgoing && <ChannelIcon channel="Instagram" />}
            </h3>
            <p>{item.text}</p>
            <time>{item.time}</time>
          </article>
        ))}
      </div>
      {notice && (
        <p className="amp-chat-notice" role="status">
          {notice}
        </p>
      )}
      <form
        className="amp-composer"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        {!notes && (
          <button
            type="button"
            className="amp-text-button"
            onClick={() => onUnavailable('Messaging channel')}
          >
            <ChannelIcon channel="Instagram" />
            Instagram
            <ChevronDown size={18} />
          </button>
        )}
        <textarea
          ref={textarea}
          aria-label={notes ? 'Internal note' : 'Reply'}
          maxLength={2000}
          placeholder={notes ? 'Add an internal note...' : 'Type your reply...'}
          value={value}
          onChange={(e) => update(e.target.value)}
        />
        <footer>
          <div>
            <button
              type="button"
              className="aml-icon-button"
              aria-label="Attach file"
              onClick={() => onUnavailable('Attach file')}
            >
              <Paperclip size={22} />
            </button>
            <button
              type="button"
              className="aml-icon-button"
              aria-label="Add smile emoji"
              onClick={() => {
                update(value + ' 🙂');
                textarea.current?.focus();
              }}
            >
              <Smile size={22} />
            </button>
            {!notes && (
              <MerchantListButton
                onClick={() => onUnavailable('Generate AI draft')}
              >
                <Sparkles size={20} />
                Generate AI draft
              </MerchantListButton>
            )}
          </div>
          <MerchantListButton
            variant="primary"
            type="submit"
            disabled={!value.trim()}
          >
            {notes ? 'Add note' : 'Send'}
          </MerchantListButton>
        </footer>
        <p className="sr-only">
          Sample conversation · messages and notes stay only on this page.
        </p>
      </form>
    </section>
  );
}

'use client';

import { useState, type FormEvent } from 'react';

export function DiscordSubscriptionForm() {
  const [webhookUrl, setWebhookUrl] = useState('');
  const [pending, setPending] = useState<'subscribe' | 'remove' | null>(null);
  const [feedback, setFeedback] = useState<{ message: string; error: boolean } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const remove = submitter instanceof HTMLButtonElement && submitter.value === 'remove';
    setPending(remove ? 'remove' : 'subscribe');
    setFeedback(null);

    try {
      const response = await fetch('/api/discord-subscriptions', {
        method: remove ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ webhookUrl }),
      });
      const result = await response.json();
      if (!response.ok) {
        setFeedback({ message: result.error || 'Something went wrong. Try again.', error: true });
        return;
      }

      setWebhookUrl('');
      setFeedback({
        message: remove
          ? 'This webhook is no longer subscribed through LootOps.'
          : 'You’re subscribed. Watch your Discord channel for free-game alerts.',
        error: false,
      });
    } catch {
      setFeedback({ message: 'Could not reach LootOps. Try again.', error: true });
    } finally {
      setPending(null);
    }
  }

  return (
    <form method="post" className="mt-7 border-t border-[#E5EAE5] pt-6" onSubmit={submit}>
      <label htmlFor="discord-webhook" className="block text-sm font-bold text-[#17211B]">
        Discord webhook URL
      </label>
      <p id="discord-webhook-help" className="mt-1 text-sm leading-relaxed text-[#68736B]">
        Copy the webhook URL from your Discord text channel. Use the same URL here to unsubscribe.
      </p>
      <input
        id="discord-webhook"
        type="password"
        inputMode="url"
        autoComplete="off"
        spellCheck={false}
        placeholder="https://discord.com/api/webhooks/…"
        maxLength={512}
        required
        value={webhookUrl}
        onChange={event => {
          setWebhookUrl(event.target.value);
          setFeedback(null);
        }}
        disabled={pending !== null}
        aria-describedby="discord-webhook-help"
        className="mt-3 min-h-12 w-full rounded-lg border border-[#D7DFD8] bg-[#F8FAF8] px-4 text-sm text-[#17211B] outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#BBF7D0]"
      />
      <div className="mt-4 flex flex-wrap gap-2.5">
        <button
          type="submit"
          value="subscribe"
          disabled={pending !== null}
          className="min-h-11 rounded-lg bg-[#15803D] px-4 text-sm font-bold text-white hover:bg-[#166534] disabled:opacity-60"
        >
          {pending === 'subscribe' ? 'Verifying…' : 'Subscribe'}
        </button>
        <button
          type="submit"
          value="remove"
          disabled={pending !== null}
          className="min-h-11 rounded-lg border border-[#D7DFD8] px-4 text-sm font-semibold text-[#17211B] hover:bg-[#F8FAF8] disabled:opacity-60"
        >
          {pending === 'remove' ? 'Removing…' : 'Unsubscribe'}
        </button>
      </div>
      {feedback && (
        <p role={feedback.error ? 'alert' : 'status'} className={`mt-4 text-sm font-medium ${feedback.error ? 'text-red-700' : 'text-[#166534]'}`}>
          {feedback.message}
        </p>
      )}
    </form>
  );
}

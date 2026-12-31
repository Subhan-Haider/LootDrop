'use client';

import { useState, type FormEvent } from 'react';
import { ArrowRight, CircleAlert, CircleCheck, Eye, EyeOff, Link2, LoaderCircle } from 'lucide-react';

export function DiscordSubscriptionForm() {
  const [webhookUrl, setWebhookUrl] = useState('');
  const [showWebhook, setShowWebhook] = useState(false);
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
      setShowWebhook(false);
      setFeedback({
        message: remove
          ? 'This webhook is no longer subscribed through LootOps.'
          : 'You’re subscribed. Watch your channel for free-game alerts.',
        error: false,
      });
    } catch {
      setFeedback({ message: 'Could not reach LootOps. Try again.', error: true });
    } finally {
      setPending(null);
    }
  }

  return (
    <form method="post" className="mt-7 border-t border-[#e5ece4] pt-6" onSubmit={submit}>
      <label htmlFor="discord-webhook" className="block text-sm font-bold text-[#14271c]">
        Discord or LootOps Cloud webhook URL
      </label>
      <p id="discord-webhook-help" className="mt-1.5 text-sm leading-6 text-[#4f6256]">
        Paste your Discord webhook URL or copy one from LootOps Cloud Notifications. LootOps Cloud sends a confirmation to your channel.
      </p>
      <div className="mt-3 flex min-h-14 items-center gap-2 rounded-xl border border-[#cfddd1] bg-[#f7faf6] pl-3 focus-within:border-[#218049] focus-within:ring-2 focus-within:ring-[#c3eed0] sm:gap-3 sm:pl-4">
        <Link2 aria-hidden="true" className="size-4 shrink-0 text-[#4c735b]" />
        <input
          id="discord-webhook"
          type={showWebhook ? 'text' : 'password'}
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="https://…"
          maxLength={512}
          required
          value={webhookUrl}
          onChange={event => {
            setWebhookUrl(event.target.value);
            setFeedback(null);
          }}
          disabled={pending !== null}
          aria-describedby="discord-webhook-help"
          className="min-h-13 min-w-0 flex-1 text-base text-[#14271c] placeholder:text-[#52695b] focus-visible:outline-none"
        />
        <button
          type="button"
          aria-label={showWebhook ? 'Hide webhook URL' : 'Show webhook URL'}
          onClick={() => setShowWebhook(visible => !visible)}
          className="mr-1 inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-[#426753] hover:bg-[#e5f1e7] hover:text-[#16442b]"
        >
          {showWebhook ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
        </button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2 sm:gap-3">
        <button
          type="submit"
          value="subscribe"
          disabled={pending !== null}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#17683b] px-4 text-sm font-bold text-white transition-colors hover:bg-[#11532e] disabled:opacity-60 sm:px-5"
        >
          {pending === 'subscribe' ? 'Verifying…' : 'Subscribe'}
          {pending === 'subscribe'
            ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
            : <ArrowRight aria-hidden="true" className="size-4" />}
        </button>
        <button
          type="submit"
          value="remove"
          disabled={pending !== null}
          className="min-h-12 rounded-xl border border-[#d6e2d7] px-4 text-sm font-bold text-[#254332] transition-colors hover:bg-[#eef6ee] disabled:opacity-60 sm:px-5"
        >
          {pending === 'remove' ? 'Removing…' : 'Unsubscribe'}
        </button>
      </div>
      <p className="mt-3 text-xs leading-5 text-[#52695b]">Use the same webhook URL to unsubscribe.</p>
      {feedback && (
        <p role={feedback.error ? 'alert' : 'status'} className={`mt-4 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium ${feedback.error ? 'border-red-200 bg-red-50 text-red-800' : 'border-green-200 bg-green-50 text-[#14532d]'}`}>
          {feedback.error
            ? <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            : <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}
          {feedback.message}
        </p>
      )}
    </form>
  );
}

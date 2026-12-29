"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { submitContactForm, type ContactFormState } from "@/lib/contact/actions";
import { Loader2 } from "lucide-react";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary w-full sm:w-auto">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Sending…
        </>
      ) : (
        "Send message"
      )}
    </button>
  );
}

const initial: ContactFormState = {};

export function ContactForm() {
  const [state, formAction] = useActionState(submitContactForm, initial);

  if (state.success) {
    return (
      <div className="rounded-xl border border-green-200 bg-green-50 p-6 text-green-900">
        <p className="font-semibold">Message received</p>
        <p className="mt-1 text-sm">
          Thank you. A DEWEL team member will respond using the contact details
          you provided. (Automated email reply will be enabled when a messaging
          provider is configured.)
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4 rounded-xl border border-dewel-neutral-200 bg-white p-6 shadow-sm">
      {state.error && (
        <div className="rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
          {state.error}
        </div>
      )}

      {/* Honeypot — hidden from users */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      <div>
        <label htmlFor="fullName" className="label">
          Full name
        </label>
        <input id="fullName" name="fullName" required className="input-field mt-1" />
        {state.fieldErrors?.fullName && (
          <p className="mt-1 text-xs text-red-600">{state.fieldErrors.fullName[0]}</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="email" className="label">
            Email
          </label>
          <input id="email" name="email" type="email" required className="input-field mt-1" />
        </div>
        <div>
          <label htmlFor="phone" className="label">
            Phone (optional)
          </label>
          <input id="phone" name="phone" type="tel" className="input-field mt-1" />
        </div>
      </div>

      <div>
        <label htmlFor="subject" className="label">
          Subject
        </label>
        <input id="subject" name="subject" required className="input-field mt-1" />
      </div>

      <div>
        <label htmlFor="message" className="label">
          Message
        </label>
        <textarea
          id="message"
          name="message"
          required
          rows={5}
          className="input-field mt-1"
        />
      </div>

      <SubmitButton />
    </form>
  );
}

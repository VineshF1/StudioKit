import type { Metadata } from "next";
import { LegalShell } from "@/components/legal-shell";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How StudioKit handles briefs, drafts, and API requests in this build.",
};

export default function PrivacyPage() {
  return (
    <LegalShell eyebrow="The fine print" title="Privacy" updated="December 2026">
      <p className="draft-note">
        This page describes how StudioKit actually handles information in this build. It is a
        plain-language draft, not legal advice. Review it and add your business details before
        a public or commercial launch.
      </p>

      <h2>What stays in your browser</h2>
      <p>
        Your draft history is saved only in this browser&apos;s local storage under the key{" "}
        <strong>studiokit.history.v1</strong>. It holds the last 20 drafts, each with the brief
        you wrote and the result that came back. Nothing in that history is uploaded to a
        StudioKit database, because StudioKit has no database.
      </p>
      <ul>
        <li>Use Delete or Clear all in the History panel to remove entries at any time.</li>
        <li>Clearing your browser data for this site removes the history as well.</li>
        <li>If your browser blocks local storage, generation still works; history is simply not saved.</li>
      </ul>

      <h2>What is sent when you generate a draft</h2>
      <p>
        When you press Generate draft, your content type, topic, tone, optional context, and
        (on regenerate) the previous titles are sent to StudioKit&apos;s own API route. That
        route forwards the brief to the AI provider configured on the server, which is one of
        Google Gemini, Groq, or NVIDIA Build. Those providers process the request under
        their own terms and privacy policies.
      </p>
      <ul>
        <li>No account, name, email address, or payment details are collected.</li>
        <li>Briefs and drafts are not stored on the server after the response is returned.</li>
        <li>API keys stay on the server in environment variables and are never sent to your browser.</li>
      </ul>

      <h2>Server logs</h2>
      <p>
        The API route writes short error lines to the server console when a request fails, so
        the operator can diagnose problems. These lines record the error code and the
        provider&apos;s response, and never include API keys. Hosting providers may keep their
        own access logs under their terms.
      </p>

      <h2>Cookies and analytics</h2>
      <p>
        StudioKit sets no cookies, runs no analytics, and embeds no third-party trackers or
        fonts loaded from a third-party server. The typefaces are served from this site.
      </p>

      <h2>Rate limiting</h2>
      <p>
        To keep the API usable, requests are counted in server memory by IP address for a
        short window. These counters are not saved to disk and are cleared when the server
        restarts.
      </p>

      <h2>Contact and changes</h2>
      <p>
        <strong>Draft note:</strong> add your contact email here before launch. If this policy
        changes, the updated date above will change with it.
      </p>
    </LegalShell>
  );
}

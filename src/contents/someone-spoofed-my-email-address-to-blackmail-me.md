---
author: Greg Miller
datetime: 2026-12-02T12:00:00Z
title: "Someone spoofed my email address to blackmail me. Here's why it didn't work."
slug: someone-spoofed-my-email-address-to-blackmail-me
featured: true
draft: false
tags:
  - email
  - security
  - dmarc
  - phishing
ogImage: "/assets/someone-spoofed-my-email-address-to-blackmail-me.png"
description: A sextortion email used my own address to fake a breach. Here's what the headers revealed, how I tightened DMARC, and what mail providers could do better.
---

![“Nice threat. Image not found.” beside a broken-image icon, illustrating the spoofed email's hidden threat.](/assets/someone-spoofed-my-email-address-to-blackmail-me.png)

_Part two, following my post on [why email forwarding broke](/posts/why-email-forwarding-broke/)._

This morning a message showed up in my inbox from… me. The sender appeared to be one of my own gregmiller.io addresses, and the subject was just a code: `[EC7C201E]`.

The body read like a creepy-pasta generator. “A light is on in the shed,” “your reflection just moved on its own,” over and over. Odd, but harmless.

The actual scam was in an attached image, a classic sextortion letter. It claimed they'd hacked my email, put a trojan on my devices, recorded me through my webcam, and would release the video unless I sent about $4,400 in bitcoin within 50 hours. None of it was true. The “I sent this from inside your account” line is supposed to make a spoofed From address look like proof of a breach.

## Table of contents

## Why it looked like it came from me

Anyone can put any address in the visible From line. The headers showed that an unrelated server sent the message. My domain's DMARC policy requested monitoring, so it left delivery decisions to the receiving provider's normal filtering.

## Why it didn't land

The threat was in an image, which can slip past filters that only scan the body text. The random prose looked like filler. The image never displayed, so the message I actually saw was nonsense. The scam depended on making me afraid enough to pay, and the threat never even made it onto my screen. Credit to Fastmail for a setup where an unexpected image attachment doesn't just splash across the screen.

## What I fixed

My domain's DMARC policy was monitor-only. With `p=none`, the domain requests no special handling based on DMARC failure. Receivers can still apply their own spam rules. I changed the policy in Cloudflare to quarantine. Here's the record with an example reporting address.

```txt
v=DMARC1; p=quarantine; pct=100; rua=mailto:dmarc@yourdomain.com; adkim=r; aspf=r
```

This asks receiving providers to treat messages that fail DMARC as suspicious. They may send those messages to spam, and the final decision is theirs. Once the reports and delivery tests confirm that my legitimate mail is authenticating, I'll tighten it to `p=reject`. The record above shows what I used. The current DMARC standard has retired the `pct` tag, so omit it when writing a new record. [RFC 9989](https://www.rfc-editor.org/rfc/rfc9989.html)

## If you get one of these

- Don't pay or reply. The deadline is there to pressure you.
- Treat a matching From address as a claim. Check the receiving provider's authentication results in the message headers.
- If you own a domain, look up its DMARC record. A policy of `p=none` lets you monitor authentication without requesting enforcement.
- Report the message as spam or phishing. In the U.S., you can also report the scam to [the FBI's Internet Crime Complaint Center](https://www.ic3.gov/).

## The bigger picture

The FTC warned about bitcoin blackmail in 2018. By 2020, it was describing emails that claimed to have webcam recordings and sometimes included a password exposed in a data breach. Malwarebytes documented the same twist I saw in 2025. The sender spoofs the recipient's own address to make them think they've lost control of their account. [FTC's 2018 warning](https://consumer.ftc.gov/consumer-alerts/2018/08/how-avoid-bitcoin-blackmail-scam) · [FTC's 2020 warning](https://consumer.ftc.gov/consumer-alerts/2020/04/scam-emails-demand-bitcoin-threaten-blackmail) · [Malwarebytes](https://www.malwarebytes.com/blog/news/2025/04/i-sent-you-an-email-from-your-email-account-sextortion-scam-claims)

In 2025, phishing and spoofing topped the FBI's list with 191,561 complaints, followed by extortion with 89,129, up from 48,223 in 2023. That category covers many forms of extortion, so the figures give a sense of scale for the category as a whole. Across all categories, IC3 received 1,008,597 complaints reporting about $20.9 billion in losses, up from about 860,000 complaints and $16.6 billion in 2024. Those figures capture what people reported. Plenty of people pay quietly, or just lose a night's sleep, and never tell anyone. [FBI IC3 2025 Annual Report (PDF)](https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf)

The cost goes beyond the ransom. Spoofed messages burn time for IT and help desks and make people less willing to trust email. If someone spoofs your business domain to scam your clients, your name is on it.

## AI is making it cheaper to scale

My scam was low-effort, with a recycled template and random filler. Hoxhunt found that the share of reported threats it classified as AI-written rose from under 5% through November 2025 to 56% in December. In a different dataset, KnowBe4 found some form of AI assistance in 86% of phishing attacks it observed over six months, up from 84% in its 2025 report and about 80% in 2024. IC3 logged 22,364 AI-related complaints across crime types in 2025, with about $893 million in reported losses. [Hoxhunt](https://hoxhunt.com/lp/phishing-trends-report-2026) · [KnowBe4](https://www.knowbe4.com/hubfs/Phishing_Threat_Trends_Report_Vol7_en-US.pdf) · [FBI IC3 (PDF)](https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf)

Fluent, personalized email is cheap to produce at scale now, so “look for typos and bad grammar” is a poor test. Domain authentication gives receiving providers evidence about who authorized the message even when the prose sounds convincing.

## The industry gap

EasyDMARC found that 52.1% of the top 1.8 million domains had a valid DMARC record in early 2026. Of all domains studied, 29.2% used `p=none` and 22.9% requested quarantine or rejection. Bulk-sender rules can get a domain as far as publishing a record. A monitor-only policy can satisfy the DMARC requirement for major providers while leaving enforcement for another day. [EasyDMARC 2026 DMARC Adoption Report](https://easydmarc.com/blog/ebook/dmarc-adoption-report-2026/) · [Valimail's Domain Report Card](https://support.valimail.com/en/articles/12985075-understanding-your-domain-report-card)

I was in that group. My domain was set to `p=none`, and I hadn't changed it.

One reason people stall is fear of breaking legitimate mail, which connects directly to my last post. Forwarding can break SPF, and changes a mailing list makes to a message can invalidate a DKIM signature. Authenticated Received Chain (ARC) lets an intermediary pass along signed authentication results from earlier in the message's journey. A receiver that trusts the intermediary can use those results in its delivery decision. [Fastmail's explanation of ARC](https://www.fastmail.com/blog/what-is-arc/)

## Where the industry should go next

- **Guide domain owners through enforcement.** DNS and mail providers can help owners identify legitimate sending services, test alignment, and move from monitoring to quarantine and rejection. Include low-volume senders like billing platforms and password-reset systems in the checks, since they can be absent from a short reporting window.
- **Flag suspicious self-spoofs.** When mail claiming to come from your address or domain fails DMARC, make that visible even under `p=none`. Take trusted forwarding and known sending services into account so the warning stays meaningful.
- **Improve ARC support for forwarding and mailing lists.** Intermediaries can preserve authentication results, and receivers can use them when they trust the organization that signed the chain. Providers should make it easier to diagnose forwarding failures before a domain tightens its policy.
- **Make reports actionable.** Show owners which senders have started failing alignment and which service needs attention. Cloudflare's DMARC Management dashboard is a start. [Cloudflare DMARC Management](https://developers.cloudflare.com/dmarc-management/)
- **Make spoofing easy to report from the inbox.** A report button should pass the original message and authentication results to the provider's abuse team. That gives the team the evidence it needs without asking recipients to inspect headers or open an attachment.

## Learn more

- [FBI IC3 2025 Annual Report (official PDF)](https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf) and [report a scam to IC3](https://www.ic3.gov/).
- [FTC guide to avoiding bitcoin blackmail](https://consumer.ftc.gov/consumer-alerts/2018/08/how-avoid-bitcoin-blackmail-scam) and [report fraud to the FTC](https://reportfraud.ftc.gov/).
- [Malwarebytes on the “I sent you an email from your email account” scam](https://www.malwarebytes.com/blog/news/2025/04/i-sent-you-an-email-from-your-email-account-sextortion-scam-claims).
- [Fastmail on SPF, DKIM, and DMARC](https://www.fastmail.help/hc/en-us/articles/1500000280461-Sender-authentication) and [how ARC works](https://www.fastmail.com/blog/what-is-arc/).
- [EasyDMARC 2026 DMARC Adoption Report](https://easydmarc.com/blog/ebook/dmarc-adoption-report-2026/).
- [Hoxhunt Phishing Trends Report 2026](https://hoxhunt.com/lp/phishing-trends-report-2026).

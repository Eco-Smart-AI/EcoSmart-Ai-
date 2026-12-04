import React from 'react';
import { LegalPage } from '@/components/legal/LegalPage';

export default function PrivacyScreen() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="Last updated 3 December 2026 · Abuja pilot"
      intro="EcoSmart AI and Innovation Ltd (“EcoSmart”, “we”), Abuja, Nigeria, runs the EcoSmart app, which connects households with verified local recyclers. This page explains what we collect, why, and your choices. We follow the Nigeria Data Protection Act 2023."
      sections={[
        {
          h: 'What we collect',
          p: [
            'Account: your name, phone number, password (stored scrambled, we can’t read it), and your email if you add it or sign in with Google.',
            'Pickups: what you recycle, rough and weighed amounts, prices, your area and pickup address, times, chats with your recycler, reviews and reports.',
            'Recyclers only: business details, NIN, a selfie, licence or CAC documents and a payout account, used to verify you. Households never see these.',
            'Wallet: your balance, money held for pickups, payments, cash-outs and the bank account you add to cash out.',
            'Scan and Mina: photos you take with Scan, what Scan said and what you picked, and questions you ask Mina.',
          ],
        },
        {
          h: 'Why we use it',
          p: [
            'To run the service: show recyclers who buy your waste, send requests, let you chat and call during a pickup, and record weights and payments.',
            'To keep people safe: verify recyclers, look into reports and disputes, and stop misuse.',
            'To improve EcoSmart, using totals (for example kilograms recycled per area), not your personal details.',
          ],
        },
        {
          h: 'Who sees what',
          p: [
            'Your address and phone number are shown to a recycler only after they accept your request, and calling only works while the pickup is in progress.',
            'EcoSmart staff can see account, pickup and report details to run and protect the service. Every admin action is logged.',
            'We do not sell your personal data.',
          ],
        },
        {
          h: 'Service providers',
          p: [
            'Supabase hosts our database, files and sign-in (servers in the EU). Render hosts the website.',
            'Google provides “Sign in with Google”, and Google Gemini identifies waste in Scan photos and answers Mina’s questions. Photos and questions are sent to Google for that answer. EcoSmart keeps your Scan photos and the result in private storage (only you and EcoSmart staff can see them) to check and improve Scan’s accuracy; you can ask us to delete them. On Google’s free tier, Google may use this content to improve its products, so please don’t include personal details in photos or questions.',
          ],
        },
        {
          h: 'How long we keep it',
          p: [
            'We keep your account and pickup history while your account is open, and records needed for disputes, fraud prevention or the law for up to 6 years after. Recycler verification documents are deleted within 12 months of an account closing.',
          ],
        },
        {
          h: 'Your rights',
          p: [
            'You can ask to see, correct or delete your data, or object to how we use it. Edit your name, area and address in Profile → My details. For anything else, email ecosmartai.ng@gmail.com and we’ll reply within 30 days. You can also complain to the Nigeria Data Protection Commission.',
          ],
        },
        {
          h: 'Children',
          p: ['EcoSmart is for people aged 18 and over.'],
        },
        {
          h: 'Contact',
          p: ['EcoSmart AI and Innovation Ltd, Abuja, Nigeria · ecosmartai.ng@gmail.com'],
        },
      ]}
    />
  );
}

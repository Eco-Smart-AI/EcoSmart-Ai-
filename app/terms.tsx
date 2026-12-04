import React from 'react';
import { LegalPage } from '@/components/legal/LegalPage';

export default function TermsScreen() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="Last updated 3 December 2026 · Abuja pilot"
      intro="These terms are an agreement between you and EcoSmart AI and Innovation Ltd (“EcoSmart”), Abuja, Nigeria, for using the EcoSmart app. By creating an account you agree to them."
      sections={[
        {
          h: 'The service',
          p: [
            'EcoSmart helps households find verified local recyclers and arrange pickups or drop-offs. The sale of the waste is between the household and the recycler; EcoSmart is not a buyer or seller.',
            'This is a pilot in Abuja. Features may change, and the service may sometimes be unavailable.',
          ],
        },
        {
          h: 'Accounts',
          p: [
            'You must be 18 or over and give true details. Keep your password private; you are responsible for what happens on your account. One account per phone number.',
            'Recyclers must pass EcoSmart’s checks before households can find them, and must keep their details and licences up to date.',
          ],
        },
        {
          h: 'Prices, weighing and payment',
          p: [
            'Prices shown are estimates. The final amount is the agreed price per kilogram times the weight on the recycler’s scale, weighed in front of the household.',
            'When a recycler accepts a request, the estimated amount is held from their EcoSmart wallet. When the household accepts the weighed amount, the held money is paid to the household’s wallet and any leftover goes back to the recycler. If the pickup is cancelled, the held money goes back to the recycler. During testing, wallets use test money only and no real money is moved until EcoSmart connects a licensed payment partner.',
            'If you disagree with an amount, tap “Something’s wrong” or use Report a problem. The held money stays held while EcoSmart reviews it, and EcoSmart may adjust the amount paid.',
          ],
        },
        {
          h: 'Rules for everyone',
          p: [
            'Be on time, polite and safe. Do not ask for or offer payment outside what you agreed, misuse anyone’s phone number or address, share false information, or use EcoSmart for anything illegal or hazardous (for example dangerous chemicals or medical waste).',
            'We may suspend or close accounts that break these rules or put others at risk.',
          ],
        },
        {
          h: 'Mina and Scan',
          p: [
            'Mina and Scan use AI and can make mistakes. Check suggestions before relying on them; the recycler’s scale decides the final weight.',
          ],
        },
        {
          h: 'Liability',
          p: [
            'EcoSmart provides the app “as is” during the pilot. To the extent the law allows, we are not responsible for losses from dealings between households and recyclers, but we will help investigate reports. Nothing here limits rights you have under Nigerian law.',
          ],
        },
        {
          h: 'Changes and law',
          p: [
            'We may update these terms and will tell you in the app before important changes. These terms are governed by the laws of the Federal Republic of Nigeria.',
            'Questions: ecosmartai.ng@gmail.com',
          ],
        },
      ]}
    />
  );
}

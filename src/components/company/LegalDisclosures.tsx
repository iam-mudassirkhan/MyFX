export function LegalDisclosures({ group = 'all' }: { group?: 'all' | 'risk' | 'regions' }) {
  return (
    <>
      {group !== 'regions' && (
        <>
          <p><strong>Risk Disclosure:</strong> The trading of foreign exchange, contracts for difference (CFDs), and various other financial instruments involve a substantial level of risk. Please be aware that there is a possibility of losing some or all of your initial investment. Therefore, it is crucial not to invest funds you cannot afford to lose. Familiarize yourself with all the associated risks of trading on margin.</p>
          <p><strong>Risk Warning:</strong> Trading in forex and other leveraged financial products involves a high level of risk and may not be suitable for all individuals. These products can result in both gains and losses, and losses may exceed the amount initially invested. It is important to fully understand the risks involved before trading. Independent professional advice should be sought if necessary.</p>
          <p><strong>Foxnance</strong> provides general advice that does not consider your specific objectives, financial situation, or needs. The content on this website should not be interpreted as personalized advice. Before trading, carefully assess your investment objectives, experience level, and risk tolerance. Be well-informed about the potential risks associated with trading, and if you have any uncertainties, seek guidance from an independent financial advisor.</p>
        </>
      )}
      {group !== 'risk' && (
        <>
          <p><strong>MaziMatic Financial Services Limited</strong> is registered under Saint Lucia Registry of International Business Companies with registration number <strong>2021-03041</strong>.</p>
          <p><strong>Restricted Region:</strong> Our services are not offered in the following regions: <strong>USA, EU member countries, Iceland, Liechtenstein, UAE and Norway</strong>. Furthermore, we are unable to provide accounts to individuals residing in countries that are currently experiencing significant and ongoing risks related to anti-money laundering and the financing of terrorism, as these risks pose a threat to the international financial system.</p>
          <p>The following countries fall under this category: <strong>Afghanistan, Angola, Bahamas, Botswana, Myanmar, Cote d'Ivoire (Ivory Coast), Crimea and Sevastopol, Cuba, Democratic People's Republic of Korea (DPRK), Democratic Republic of Congo, Liberia, Ghana, Iran, Iraq, Mongolia, Pakistan, Panama, Somalia, Sudan, Syria, Trinidad and Tobago, Yemen, Zimbabwe</strong>.</p>
        </>
      )}
    </>
  )
}

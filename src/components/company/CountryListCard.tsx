export function CountryListCard({ countries }: { countries: string[] }) {
  return (
    <ul className="country-list-card">
      {countries.map((country) => <li key={country}>{country}</li>)}
    </ul>
  )
}

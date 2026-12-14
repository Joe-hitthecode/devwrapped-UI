// ---------------------------------------------------------------------------
// Dev Wrapped Global: country list and sample developer population.
//
// Country centroids are approximate public-domain geographic centres. The
// developers are generated deterministically from a fixed seed, so every
// visitor sees the same sample world. Nothing here is real GitHub data; the
// backend will replace `buildSeedDevs` later.
// ---------------------------------------------------------------------------

export interface Country {
  code: string;
  name: string;
  lat: number;
  lng: number;
  /** Rough half-width in degrees used to scatter developers around the centre. */
  spread: number;
  /** Relative share of developers. */
  weight: number;
}

export const COUNTRIES: Country[] = [
  { code: 'US', name: 'United States', lat: 39.8, lng: -98.6, spread: 11, weight: 20 },
  { code: 'CA', name: 'Canada', lat: 51, lng: -100, spread: 8, weight: 4 },
  { code: 'MX', name: 'Mexico', lat: 23.6, lng: -102.5, spread: 5, weight: 2 },
  { code: 'BR', name: 'Brazil', lat: -14.2, lng: -51.9, spread: 8, weight: 6 },
  { code: 'AR', name: 'Argentina', lat: -34.6, lng: -64.2, spread: 5, weight: 1.5 },
  { code: 'CL', name: 'Chile', lat: -33.5, lng: -70.7, spread: 2.5, weight: 1 },
  { code: 'CO', name: 'Colombia', lat: 4.6, lng: -74.1, spread: 3, weight: 1.2 },
  { code: 'PE', name: 'Peru', lat: -9.2, lng: -75, spread: 3, weight: 0.7 },
  { code: 'GB', name: 'United Kingdom', lat: 54, lng: -2, spread: 2, weight: 5 },
  { code: 'IE', name: 'Ireland', lat: 53.4, lng: -8.2, spread: 1, weight: 1 },
  { code: 'FR', name: 'France', lat: 46.6, lng: 2.4, spread: 3, weight: 4 },
  { code: 'DE', name: 'Germany', lat: 51.1, lng: 10.4, spread: 2.5, weight: 6 },
  { code: 'NL', name: 'Netherlands', lat: 52.2, lng: 5.3, spread: 1, weight: 2 },
  { code: 'BE', name: 'Belgium', lat: 50.6, lng: 4.6, spread: 0.8, weight: 0.8 },
  { code: 'ES', name: 'Spain', lat: 40.2, lng: -3.7, spread: 3, weight: 2.5 },
  { code: 'PT', name: 'Portugal', lat: 39.6, lng: -8, spread: 1.2, weight: 1 },
  { code: 'IT', name: 'Italy', lat: 42.8, lng: 12.5, spread: 3, weight: 2.5 },
  { code: 'CH', name: 'Switzerland', lat: 46.8, lng: 8.2, spread: 0.9, weight: 1 },
  { code: 'AT', name: 'Austria', lat: 47.5, lng: 14.5, spread: 1.2, weight: 0.8 },
  { code: 'PL', name: 'Poland', lat: 52.1, lng: 19.4, spread: 2.2, weight: 2.5 },
  { code: 'CZ', name: 'Czechia', lat: 49.8, lng: 15.5, spread: 1, weight: 0.8 },
  { code: 'SE', name: 'Sweden', lat: 62, lng: 15, spread: 3, weight: 1.5 },
  { code: 'NO', name: 'Norway', lat: 61, lng: 9, spread: 3, weight: 1 },
  { code: 'FI', name: 'Finland', lat: 63.5, lng: 26, spread: 2.5, weight: 1 },
  { code: 'DK', name: 'Denmark', lat: 56, lng: 9.5, spread: 1, weight: 0.8 },
  { code: 'UA', name: 'Ukraine', lat: 49, lng: 31.5, spread: 3, weight: 2 },
  { code: 'RO', name: 'Romania', lat: 45.9, lng: 25, spread: 1.8, weight: 1 },
  { code: 'GR', name: 'Greece', lat: 39.1, lng: 22, spread: 1.5, weight: 0.7 },
  { code: 'TR', name: 'Türkiye', lat: 39, lng: 35.2, spread: 3, weight: 2 },
  { code: 'RU', name: 'Russia', lat: 56, lng: 38, spread: 6, weight: 3 },
  { code: 'IL', name: 'Israel', lat: 31.4, lng: 35, spread: 0.6, weight: 0.8 },
  { code: 'EG', name: 'Egypt', lat: 26.8, lng: 30.8, spread: 2.5, weight: 1 },
  { code: 'NG', name: 'Nigeria', lat: 9.1, lng: 8.7, spread: 2.5, weight: 2 },
  { code: 'GH', name: 'Ghana', lat: 7.9, lng: -1, spread: 1.2, weight: 0.7 },
  { code: 'KE', name: 'Kenya', lat: -0.2, lng: 37.9, spread: 2, weight: 1 },
  { code: 'ZA', name: 'South Africa', lat: -29, lng: 24.5, spread: 3, weight: 1.5 },
  { code: 'MA', name: 'Morocco', lat: 31.8, lng: -7.1, spread: 2, weight: 0.7 },
  { code: 'ET', name: 'Ethiopia', lat: 9.1, lng: 40.5, spread: 2.5, weight: 0.5 },
  { code: 'TZ', name: 'Tanzania', lat: -6.4, lng: 34.9, spread: 2, weight: 0.4 },
  { code: 'SA', name: 'Saudi Arabia', lat: 24, lng: 45, spread: 3, weight: 0.8 },
  { code: 'AE', name: 'United Arab Emirates', lat: 24.3, lng: 54.3, spread: 1, weight: 0.7 },
  { code: 'IR', name: 'Iran', lat: 32.4, lng: 53.7, spread: 3, weight: 1 },
  { code: 'KZ', name: 'Kazakhstan', lat: 48, lng: 67, spread: 4, weight: 0.4 },
  { code: 'IN', name: 'India', lat: 22, lng: 79, spread: 6, weight: 9 },
  { code: 'PK', name: 'Pakistan', lat: 30.4, lng: 69.3, spread: 3, weight: 1.2 },
  { code: 'BD', name: 'Bangladesh', lat: 23.7, lng: 90.4, spread: 1.2, weight: 1 },
  { code: 'LK', name: 'Sri Lanka', lat: 7.8, lng: 80.7, spread: 1, weight: 0.3 },
  { code: 'CN', name: 'China', lat: 34.5, lng: 108, spread: 8, weight: 9 },
  { code: 'JP', name: 'Japan', lat: 36.2, lng: 138.2, spread: 2.5, weight: 3.5 },
  { code: 'KR', name: 'South Korea', lat: 36.5, lng: 127.9, spread: 1.2, weight: 2.5 },
  { code: 'TW', name: 'Taiwan', lat: 23.7, lng: 121, spread: 0.8, weight: 1 },
  { code: 'VN', name: 'Vietnam', lat: 15.9, lng: 107, spread: 3, weight: 1.5 },
  { code: 'TH', name: 'Thailand', lat: 15, lng: 101, spread: 2.5, weight: 1 },
  { code: 'MY', name: 'Malaysia', lat: 4.2, lng: 102, spread: 1.5, weight: 0.8 },
  { code: 'SG', name: 'Singapore', lat: 1.35, lng: 103.8, spread: 0.2, weight: 0.8 },
  { code: 'ID', name: 'Indonesia', lat: -2.5, lng: 118, spread: 6, weight: 2 },
  { code: 'PH', name: 'Philippines', lat: 12.9, lng: 122.9, spread: 2.5, weight: 1 },
  { code: 'AU', name: 'Australia', lat: -30, lng: 145, spread: 7, weight: 2.5 },
  { code: 'NZ', name: 'New Zealand', lat: -41, lng: 172.5, spread: 2, weight: 0.7 },
  // Remaining countries (small sample weight) so every country can be picked.
  { code: 'AF', name: 'Afghanistan', lat: 33.9, lng: 67.7, spread: 2.5, weight: 0.1 },
  { code: 'AL', name: 'Albania', lat: 41.2, lng: 20.2, spread: 0.7, weight: 0.15 },
  { code: 'DZ', name: 'Algeria', lat: 28, lng: 2.6, spread: 4, weight: 0.3 },
  { code: 'AD', name: 'Andorra', lat: 42.5, lng: 1.6, spread: 0.1, weight: 0.05 },
  { code: 'AO', name: 'Angola', lat: -11.2, lng: 17.9, spread: 3, weight: 0.1 },
  { code: 'AG', name: 'Antigua and Barbuda', lat: 17.1, lng: -61.8, spread: 0.1, weight: 0.05 },
  { code: 'AM', name: 'Armenia', lat: 40.1, lng: 45, spread: 0.6, weight: 0.2 },
  { code: 'AZ', name: 'Azerbaijan', lat: 40.4, lng: 47.6, spread: 0.9, weight: 0.2 },
  { code: 'BS', name: 'Bahamas', lat: 25, lng: -77.4, spread: 0.6, weight: 0.05 },
  { code: 'BH', name: 'Bahrain', lat: 26, lng: 50.55, spread: 0.1, weight: 0.1 },
  { code: 'BB', name: 'Barbados', lat: 13.2, lng: -59.5, spread: 0.1, weight: 0.05 },
  { code: 'BY', name: 'Belarus', lat: 53.7, lng: 27.9, spread: 1.6, weight: 0.5 },
  { code: 'BZ', name: 'Belize', lat: 17.2, lng: -88.5, spread: 0.5, weight: 0.05 },
  { code: 'BJ', name: 'Benin', lat: 9.3, lng: 2.3, spread: 1.2, weight: 0.1 },
  { code: 'BT', name: 'Bhutan', lat: 27.5, lng: 90.4, spread: 0.6, weight: 0.05 },
  { code: 'BO', name: 'Bolivia', lat: -16.3, lng: -63.6, spread: 3, weight: 0.15 },
  { code: 'BA', name: 'Bosnia and Herzegovina', lat: 43.9, lng: 17.7, spread: 0.7, weight: 0.15 },
  { code: 'BW', name: 'Botswana', lat: -22.3, lng: 24.7, spread: 2, weight: 0.05 },
  { code: 'BN', name: 'Brunei', lat: 4.5, lng: 114.7, spread: 0.2, weight: 0.05 },
  { code: 'BG', name: 'Bulgaria', lat: 42.7, lng: 25.5, spread: 1.2, weight: 0.5 },
  { code: 'BF', name: 'Burkina Faso', lat: 12.2, lng: -1.6, spread: 1.6, weight: 0.05 },
  { code: 'BI', name: 'Burundi', lat: -3.4, lng: 29.9, spread: 0.5, weight: 0.05 },
  { code: 'CV', name: 'Cabo Verde', lat: 16, lng: -24, spread: 0.3, weight: 0.05 },
  { code: 'KH', name: 'Cambodia', lat: 12.6, lng: 104.9, spread: 1.2, weight: 0.1 },
  { code: 'CM', name: 'Cameroon', lat: 7.4, lng: 12.4, spread: 2, weight: 0.15 },
  { code: 'CF', name: 'Central African Republic', lat: 6.6, lng: 20.9, spread: 2, weight: 0.03 },
  { code: 'TD', name: 'Chad', lat: 15.5, lng: 18.7, spread: 3, weight: 0.03 },
  { code: 'KM', name: 'Comoros', lat: -11.9, lng: 43.9, spread: 0.2, weight: 0.03 },
  { code: 'CG', name: 'Congo', lat: -0.2, lng: 15.8, spread: 1.5, weight: 0.05 },
  { code: 'CD', name: 'Congo (DRC)', lat: -2.9, lng: 23.7, spread: 3.5, weight: 0.1 },
  { code: 'CR', name: 'Costa Rica', lat: 9.7, lng: -83.8, spread: 0.7, weight: 0.2 },
  { code: 'CI', name: "Côte d'Ivoire", lat: 7.5, lng: -5.5, spread: 1.5, weight: 0.1 },
  { code: 'HR', name: 'Croatia', lat: 45.1, lng: 15.2, spread: 1, weight: 0.3 },
  { code: 'CU', name: 'Cuba', lat: 21.5, lng: -79.5, spread: 1.5, weight: 0.05 },
  { code: 'CY', name: 'Cyprus', lat: 35.1, lng: 33.4, spread: 0.4, weight: 0.15 },
  { code: 'DJ', name: 'Djibouti', lat: 11.8, lng: 42.6, spread: 0.3, weight: 0.03 },
  { code: 'DM', name: 'Dominica', lat: 15.4, lng: -61.4, spread: 0.1, weight: 0.03 },
  { code: 'DO', name: 'Dominican Republic', lat: 18.7, lng: -70.2, spread: 0.7, weight: 0.15 },
  { code: 'EC', name: 'Ecuador', lat: -1.8, lng: -78.2, spread: 1.3, weight: 0.3 },
  { code: 'SV', name: 'El Salvador', lat: 13.8, lng: -88.9, spread: 0.4, weight: 0.1 },
  { code: 'GQ', name: 'Equatorial Guinea', lat: 1.7, lng: 10.3, spread: 0.5, weight: 0.03 },
  { code: 'ER', name: 'Eritrea', lat: 15.2, lng: 39.8, spread: 1, weight: 0.03 },
  { code: 'EE', name: 'Estonia', lat: 58.6, lng: 25, spread: 0.8, weight: 0.3 },
  { code: 'SZ', name: 'Eswatini', lat: -26.5, lng: 31.5, spread: 0.3, weight: 0.03 },
  { code: 'FJ', name: 'Fiji', lat: -17.7, lng: 178, spread: 0.5, weight: 0.03 },
  { code: 'GA', name: 'Gabon', lat: -0.8, lng: 11.6, spread: 1.2, weight: 0.03 },
  { code: 'GM', name: 'Gambia', lat: 13.4, lng: -15.3, spread: 0.3, weight: 0.03 },
  { code: 'GE', name: 'Georgia', lat: 42.3, lng: 43.4, spread: 0.8, weight: 0.2 },
  { code: 'GD', name: 'Grenada', lat: 12.1, lng: -61.7, spread: 0.1, weight: 0.03 },
  { code: 'GT', name: 'Guatemala', lat: 15.8, lng: -90.2, spread: 0.7, weight: 0.1 },
  { code: 'GN', name: 'Guinea', lat: 9.9, lng: -11.4, spread: 1.3, weight: 0.03 },
  { code: 'GW', name: 'Guinea-Bissau', lat: 12, lng: -15, spread: 0.5, weight: 0.03 },
  { code: 'GY', name: 'Guyana', lat: 4.9, lng: -58.9, spread: 1, weight: 0.03 },
  { code: 'HT', name: 'Haiti', lat: 19, lng: -72.4, spread: 0.5, weight: 0.03 },
  { code: 'HN', name: 'Honduras', lat: 14.8, lng: -86.6, spread: 0.9, weight: 0.05 },
  { code: 'HK', name: 'Hong Kong', lat: 22.3, lng: 114.2, spread: 0.1, weight: 0.5 },
  { code: 'HU', name: 'Hungary', lat: 47.2, lng: 19.5, spread: 1.2, weight: 0.5 },
  { code: 'IS', name: 'Iceland', lat: 64.9, lng: -18.6, spread: 1.5, weight: 0.1 },
  { code: 'IQ', name: 'Iraq', lat: 33.2, lng: 43.7, spread: 2.2, weight: 0.15 },
  { code: 'JM', name: 'Jamaica', lat: 18.1, lng: -77.3, spread: 0.4, weight: 0.05 },
  { code: 'JO', name: 'Jordan', lat: 31.2, lng: 36.5, spread: 0.8, weight: 0.15 },
  { code: 'KI', name: 'Kiribati', lat: 1.9, lng: -157.4, spread: 0.2, weight: 0.02 },
  { code: 'XK', name: 'Kosovo', lat: 42.6, lng: 20.9, spread: 0.4, weight: 0.05 },
  { code: 'KW', name: 'Kuwait', lat: 29.3, lng: 47.5, spread: 0.3, weight: 0.1 },
  { code: 'KG', name: 'Kyrgyzstan', lat: 41.2, lng: 74.8, spread: 1.2, weight: 0.05 },
  { code: 'LA', name: 'Laos', lat: 19.9, lng: 102.5, spread: 1.5, weight: 0.03 },
  { code: 'LV', name: 'Latvia', lat: 56.9, lng: 24.6, spread: 0.7, weight: 0.2 },
  { code: 'LB', name: 'Lebanon', lat: 33.9, lng: 35.9, spread: 0.3, weight: 0.15 },
  { code: 'LS', name: 'Lesotho', lat: -29.6, lng: 28.2, spread: 0.4, weight: 0.02 },
  { code: 'LR', name: 'Liberia', lat: 6.4, lng: -9.4, spread: 0.8, weight: 0.03 },
  { code: 'LY', name: 'Libya', lat: 27, lng: 17.2, spread: 3.5, weight: 0.05 },
  { code: 'LI', name: 'Liechtenstein', lat: 47.2, lng: 9.55, spread: 0.05, weight: 0.02 },
  { code: 'LT', name: 'Lithuania', lat: 55.2, lng: 23.9, spread: 0.8, weight: 0.3 },
  { code: 'LU', name: 'Luxembourg', lat: 49.8, lng: 6.1, spread: 0.2, weight: 0.15 },
  { code: 'MO', name: 'Macao', lat: 22.2, lng: 113.55, spread: 0.05, weight: 0.03 },
  { code: 'MG', name: 'Madagascar', lat: -19.4, lng: 46.7, spread: 2.5, weight: 0.05 },
  { code: 'MW', name: 'Malawi', lat: -13.3, lng: 34.3, spread: 1, weight: 0.03 },
  { code: 'MV', name: 'Maldives', lat: 3.2, lng: 73.2, spread: 0.2, weight: 0.03 },
  { code: 'ML', name: 'Mali', lat: 17.6, lng: -3.9, spread: 3, weight: 0.03 },
  { code: 'MT', name: 'Malta', lat: 35.9, lng: 14.4, spread: 0.1, weight: 0.1 },
  { code: 'MH', name: 'Marshall Islands', lat: 7.1, lng: 171.2, spread: 0.2, weight: 0.02 },
  { code: 'MR', name: 'Mauritania', lat: 20.3, lng: -10.9, spread: 3, weight: 0.03 },
  { code: 'MU', name: 'Mauritius', lat: -20.3, lng: 57.6, spread: 0.2, weight: 0.05 },
  { code: 'FM', name: 'Micronesia', lat: 6.9, lng: 158.2, spread: 0.3, weight: 0.02 },
  { code: 'MD', name: 'Moldova', lat: 47.2, lng: 28.5, spread: 0.7, weight: 0.1 },
  { code: 'MC', name: 'Monaco', lat: 43.74, lng: 7.42, spread: 0.02, weight: 0.02 },
  { code: 'MN', name: 'Mongolia', lat: 46.9, lng: 103.8, spread: 4, weight: 0.05 },
  { code: 'ME', name: 'Montenegro', lat: 42.7, lng: 19.3, spread: 0.4, weight: 0.05 },
  { code: 'MZ', name: 'Mozambique', lat: -18.7, lng: 35.5, spread: 3, weight: 0.05 },
  { code: 'MM', name: 'Myanmar', lat: 21.9, lng: 96, spread: 2.5, weight: 0.1 },
  { code: 'NA', name: 'Namibia', lat: -22, lng: 17.1, spread: 2.5, weight: 0.05 },
  { code: 'NR', name: 'Nauru', lat: -0.52, lng: 166.9, spread: 0.02, weight: 0.02 },
  { code: 'NP', name: 'Nepal', lat: 28.4, lng: 84.1, spread: 1.2, weight: 0.2 },
  { code: 'NI', name: 'Nicaragua', lat: 12.9, lng: -85.2, spread: 0.9, weight: 0.05 },
  { code: 'NE', name: 'Niger', lat: 17.6, lng: 8.1, spread: 3, weight: 0.03 },
  { code: 'KP', name: 'North Korea', lat: 40.3, lng: 127.5, spread: 1, weight: 0.02 },
  { code: 'MK', name: 'North Macedonia', lat: 41.6, lng: 21.7, spread: 0.5, weight: 0.1 },
  { code: 'OM', name: 'Oman', lat: 21.5, lng: 55.9, spread: 2, weight: 0.1 },
  { code: 'PW', name: 'Palau', lat: 7.5, lng: 134.6, spread: 0.1, weight: 0.02 },
  { code: 'PS', name: 'Palestine', lat: 31.9, lng: 35.2, spread: 0.3, weight: 0.05 },
  { code: 'PA', name: 'Panama', lat: 8.5, lng: -80.8, spread: 0.7, weight: 0.1 },
  { code: 'PG', name: 'Papua New Guinea', lat: -6.3, lng: 143.9, spread: 2.5, weight: 0.03 },
  { code: 'PY', name: 'Paraguay', lat: -23.4, lng: -58.4, spread: 1.8, weight: 0.1 },
  { code: 'PR', name: 'Puerto Rico', lat: 18.2, lng: -66.6, spread: 0.3, weight: 0.1 },
  { code: 'QA', name: 'Qatar', lat: 25.3, lng: 51.2, spread: 0.2, weight: 0.1 },
  { code: 'RW', name: 'Rwanda', lat: -1.9, lng: 29.9, spread: 0.4, weight: 0.1 },
  { code: 'KN', name: 'Saint Kitts and Nevis', lat: 17.3, lng: -62.7, spread: 0.1, weight: 0.02 },
  { code: 'LC', name: 'Saint Lucia', lat: 13.9, lng: -61, spread: 0.1, weight: 0.02 },
  { code: 'VC', name: 'Saint Vincent and the Grenadines', lat: 13.2, lng: -61.2, spread: 0.1, weight: 0.02 },
  { code: 'WS', name: 'Samoa', lat: -13.76, lng: -172.1, spread: 0.2, weight: 0.02 },
  { code: 'SM', name: 'San Marino', lat: 43.94, lng: 12.46, spread: 0.02, weight: 0.02 },
  { code: 'ST', name: 'São Tomé and Príncipe', lat: 0.2, lng: 6.6, spread: 0.1, weight: 0.02 },
  { code: 'SN', name: 'Senegal', lat: 14.5, lng: -14.5, spread: 1, weight: 0.1 },
  { code: 'RS', name: 'Serbia', lat: 44, lng: 21, spread: 1, weight: 0.4 },
  { code: 'SC', name: 'Seychelles', lat: -4.7, lng: 55.5, spread: 0.1, weight: 0.02 },
  { code: 'SL', name: 'Sierra Leone', lat: 8.5, lng: -11.8, spread: 0.7, weight: 0.03 },
  { code: 'SK', name: 'Slovakia', lat: 48.7, lng: 19.7, spread: 0.8, weight: 0.3 },
  { code: 'SI', name: 'Slovenia', lat: 46.1, lng: 14.8, spread: 0.5, weight: 0.2 },
  { code: 'SB', name: 'Solomon Islands', lat: -9.6, lng: 160.2, spread: 0.8, weight: 0.02 },
  { code: 'SO', name: 'Somalia', lat: 5.2, lng: 46.2, spread: 3, weight: 0.03 },
  { code: 'SS', name: 'South Sudan', lat: 7.9, lng: 30, spread: 2, weight: 0.02 },
  { code: 'SD', name: 'Sudan', lat: 15.6, lng: 30, spread: 3.5, weight: 0.05 },
  { code: 'SR', name: 'Suriname', lat: 4, lng: -56, spread: 1, weight: 0.02 },
  { code: 'SY', name: 'Syria', lat: 35, lng: 38.5, spread: 1.5, weight: 0.05 },
  { code: 'TJ', name: 'Tajikistan', lat: 38.9, lng: 71, spread: 1, weight: 0.03 },
  { code: 'TL', name: 'Timor-Leste', lat: -8.8, lng: 125.7, spread: 0.3, weight: 0.02 },
  { code: 'TG', name: 'Togo', lat: 8.6, lng: 0.8, spread: 0.8, weight: 0.03 },
  { code: 'TO', name: 'Tonga', lat: -21.2, lng: -175.2, spread: 0.2, weight: 0.02 },
  { code: 'TT', name: 'Trinidad and Tobago', lat: 10.7, lng: -61.2, spread: 0.2, weight: 0.05 },
  { code: 'TN', name: 'Tunisia', lat: 34, lng: 9.5, spread: 1.3, weight: 0.2 },
  { code: 'TM', name: 'Turkmenistan', lat: 39, lng: 59.6, spread: 2, weight: 0.02 },
  { code: 'TV', name: 'Tuvalu', lat: -7.1, lng: 177.6, spread: 0.1, weight: 0.02 },
  { code: 'UG', name: 'Uganda', lat: 1.4, lng: 32.3, spread: 1, weight: 0.15 },
  { code: 'UY', name: 'Uruguay', lat: -32.5, lng: -55.8, spread: 1, weight: 0.2 },
  { code: 'UZ', name: 'Uzbekistan', lat: 41.4, lng: 64.6, spread: 2, weight: 0.15 },
  { code: 'VU', name: 'Vanuatu', lat: -15.4, lng: 166.9, spread: 0.5, weight: 0.02 },
  { code: 'VA', name: 'Vatican City', lat: 41.9, lng: 12.45, spread: 0.01, weight: 0.01 },
  { code: 'VE', name: 'Venezuela', lat: 6.4, lng: -66.6, spread: 2.5, weight: 0.15 },
  { code: 'YE', name: 'Yemen', lat: 15.6, lng: 48.5, spread: 2, weight: 0.03 },
  { code: 'ZM', name: 'Zambia', lat: -13.1, lng: 27.8, spread: 2, weight: 0.05 },
  { code: 'ZW', name: 'Zimbabwe', lat: -19, lng: 29.2, spread: 1.5, weight: 0.05 },
];

export const COUNTRY_BY_CODE: Record<string, Country> = Object.fromEntries(
  COUNTRIES.map((country) => [country.code, country]),
);

export const COUNTRIES_BY_NAME = [...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name));

export function flagEmoji(code: string): string {
  return String.fromCodePoint(...Array.from(code.toUpperCase()).map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

export interface GlobeDev {
  id: string;
  name: string;
  handle: string;
  initials: string;
  color: string;
  country: string;
  lat: number;
  lng: number;
  commits: number;
  repos: number;
  you?: boolean;
}

/** What gets saved when a visitor adds their wrap to the globe. */
export interface GlobeEntry {
  country: string;
  name: string;
  handle: string;
  initials: string;
  color: string;
  commits: number;
  repos: number;
}

const FIRST = [
  'Maya', 'Kofi', 'Zara', 'Leo', 'Aiko', 'Mateo', 'Priya', 'Lukas', 'Amara', 'Noah', 'Sofia', 'Omar',
  'Yuki', 'Elena', 'Arjun', 'Chloe', 'Tariq', 'Ines', 'Hiro', 'Nia', 'Diego', 'Freya', 'Ravi', 'Mei',
  'Jonas', 'Lina', 'Kwame', 'Anya', 'Felix', 'Sana', 'Ivan', 'Camila', 'Dev', 'Hana', 'Tomas', 'Ayo',
];
const LAST = [
  'Chen', 'Mensah', 'Ahmed', 'Park', 'Tanaka', 'Silva', 'Patel', 'Novak', 'Okafor', 'Larsen', 'Rossi',
  'Haddad', 'Sato', 'Petrov', 'Rao', 'Dubois', 'Khan', 'Costa', 'Kim', 'Adeyemi', 'Garcia', 'Berg',
  'Nair', 'Wang', 'Weber', 'Santos', 'Boateng', 'Ivanova', 'Muller', 'Ali', 'Kowalski', 'Reyes', 'Singh',
  'Ito', 'Horvat', 'Eze',
];
const COLORS = ['#FF6EB1', '#3DDC97', '#7AB8FF', '#D9FF4A', '#FF9F43', '#C79BFF', '#5EEAD4', '#FFB4A2'];

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (const char of value) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return hash >>> 0;
}

function scatter(country: Country, rng: () => number, scale = 1) {
  const gaussian = () => (rng() + rng() + rng() - 1.5) * (2 / 1.5);
  const lat = Math.max(-80, Math.min(80, country.lat + gaussian() * country.spread * 0.7 * scale));
  const lng = country.lng + (gaussian() * country.spread * scale) / Math.max(0.35, Math.cos((lat * Math.PI) / 180));
  return { lat, lng: ((((lng + 180) % 360) + 360) % 360) - 180 };
}

export function buildSeedDevs(count = 220): GlobeDev[] {
  const rng = mulberry32(2026);
  const totalWeight = COUNTRIES.reduce((sum, country) => sum + country.weight, 0);
  const used = new Set<string>();

  return Array.from({ length: count }, (_, index) => {
    let pick = rng() * totalWeight;
    const country = COUNTRIES.find((candidate) => (pick -= candidate.weight) < 0) ?? COUNTRIES[0];

    let first = FIRST[Math.floor(rng() * FIRST.length)];
    let last = LAST[Math.floor(rng() * LAST.length)];
    while (used.has(`${first} ${last}`)) {
      first = FIRST[Math.floor(rng() * FIRST.length)];
      last = LAST[Math.floor(rng() * LAST.length)];
    }
    used.add(`${first} ${last}`);

    const commits = Math.min(4300, Math.round(160 + -Math.log(1 - rng()) * 640));
    return {
      id: `seed-${index}`,
      name: `${first} ${last}`,
      handle: `${first}${last[0]}`.toLowerCase() + Math.floor(rng() * 90 + 10),
      initials: `${first[0]}${last[0]}`,
      color: COLORS[Math.floor(rng() * COLORS.length)],
      country: country.code,
      ...scatter(country, rng),
      commits,
      repos: Math.max(2, Math.round(2 + rng() * 30 + commits / 220)),
    };
  });
}

export const SEED_DEVS = buildSeedDevs();

export function entryToDev(entry: GlobeEntry): GlobeDev {
  const country = COUNTRY_BY_CODE[entry.country] ?? COUNTRIES[0];
  // A small, stable offset keeps you off the exact centre with other pins.
  const { lat, lng } = scatter(country, mulberry32(hashString(entry.name)), 0.25);
  return { ...entry, id: 'you', lat, lng, you: true };
}

export function withEntry(entry: GlobeEntry | null): GlobeDev[] {
  return entry ? [entryToDev(entry), ...SEED_DEVS] : SEED_DEVS;
}

export interface GlobeStats {
  developers: number;
  commits: number;
  projects: number;
  topCountry: { code: string; name: string; commits: number; developers: number };
  countryTotals: { code: string; name: string; commits: number; developers: number }[];
}

export function computeStats(devs: GlobeDev[]): GlobeStats {
  const totals = new Map<string, { commits: number; developers: number }>();
  let commits = 0;
  let projects = 0;
  for (const dev of devs) {
    commits += dev.commits;
    projects += dev.repos;
    const current = totals.get(dev.country) ?? { commits: 0, developers: 0 };
    current.commits += dev.commits;
    current.developers += 1;
    totals.set(dev.country, current);
  }
  const countryTotals = [...totals.entries()]
    .map(([code, value]) => ({ code, name: COUNTRY_BY_CODE[code]?.name ?? code, ...value }))
    .sort((a, b) => b.commits - a.commits);
  return { developers: devs.length, commits, projects, topCountry: countryTotals[0], countryTotals };
}

const GLOBE_ENTRY_KEY = 'dev-wrapped-globe-entry';

export function loadGlobeEntry(): GlobeEntry | null {
  try {
    const raw = localStorage.getItem(GLOBE_ENTRY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GlobeEntry;
    return COUNTRY_BY_CODE[parsed.country] && typeof parsed.name === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

export function saveGlobeEntry(entry: GlobeEntry | null) {
  try {
    if (entry) localStorage.setItem(GLOBE_ENTRY_KEY, JSON.stringify(entry));
    else localStorage.removeItem(GLOBE_ENTRY_KEY);
  } catch {
    // The entry still shows for this visit.
  }
}

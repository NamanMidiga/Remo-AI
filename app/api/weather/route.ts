import { NextRequest, NextResponse } from 'next/server';

// Map WMO weather codes to descriptions
function getWeatherDescription(code: number): string {
  const weatherMap: { [key: number]: string } = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Foggy',
    48: 'Foggy',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Heavy drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    71: 'Slight snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Slight rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    85: 'Slight snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with hail',
    99: 'Thunderstorm with hail',
  };
  return weatherMap[code] || 'Unknown';
}

export async function POST(request: NextRequest) {
  try {
    const { latitude, longitude, location } = await request.json();

    let lat = typeof latitude === 'number' ? latitude : undefined;
    let lon = typeof longitude === 'number' ? longitude : undefined;
    let locationName = location || 'New York';

    if ((lat === undefined || lon === undefined) && location) {
      try {
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(location)}&count=1&language=en&format=json`;
        const geoRes = await fetch(geoUrl);
        if (geoRes.ok) {
          const geoData = await geoRes.json() as {
            results?: Array<{ latitude: number; longitude: number; name?: string }>;
          };
          const first = geoData.results?.[0];
          if (first) {
            lat = first.latitude;
            lon = first.longitude;
            locationName = first.name || location;
          }
        }
      } catch (geoError) {
        console.warn('⚠️ Geocoding failed, falling back to default coordinates:', geoError);
      }
    }

    // Default to New York if no coordinates or geocode match found
    lat = lat ?? 40.7128;
    lon = lon ?? -74.0060;

    console.log(`📍 Fetching weather for ${locationName} (${lat}, ${lon})`);

    // Fetch weather data from Open-Meteo (free, no API key needed)
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m&temperature_unit=fahrenheit`;

    const response = await fetch(weatherUrl);

    if (!response.ok) {
      throw new Error(`Weather API error: ${response.status}`);
    }

    const data = await response.json();
    const current = data.current;

    const weatherDescription = getWeatherDescription(current.weather_code);

    const weatherInfo = {
      location: locationName,
      temperature: current.temperature_2m,
      condition: weatherDescription,
      humidity: current.relative_humidity_2m,
      windSpeed: current.wind_speed_10m,
      formatted: `${locationName}: ${current.temperature_2m}°F and ${weatherDescription}. Humidity is ${current.relative_humidity_2m}%. Wind speed is ${current.wind_speed_10m} mph.`,
    };

    console.log('✅ Weather fetched:', weatherInfo);

    return NextResponse.json({
      success: true,
      data: weatherInfo,
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Weather API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch weather', details: errorMessage },
      { status: 500 }
    );
  }
}

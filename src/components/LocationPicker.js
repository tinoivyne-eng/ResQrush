import { useState } from 'react'
import {
  APIProvider, Map, AdvancedMarker, useMapsLibrary,
} from '@vis.gl/react-google-maps'

const ZIMBABWE_BOUNDS = { north: -15.6, south: -22.5, east: 33.1, west: 25.2 }
const DEFAULT_CENTER = { lat: -17.83, lng: 31.05 } // Harare

function Picker({ onChange }) {
  const geocodingLib = useMapsLibrary('geocoding')
  const [pos, setPos] = useState(null)
  const [address, setAddress] = useState('')

  const update = async (lat, lng) => {
    setPos({ lat, lng })
    let formatted = '', placeId = ''
    if (geocodingLib) {
      try {
        const { results } = await new geocodingLib.Geocoder().geocode({
          location: { lat, lng },
        })
        if (results[0]) {
          formatted = results[0].formatted_address
          placeId = results[0].place_id
        }
      } catch (e) {
        console.error('Geocoding failed', e)
      }
    }
    setAddress(formatted)
    onChange({ latitude: lat, longitude: lng, formatted_address: formatted, place_id: placeId })
  }

  const useMyLocation = () => {
    if (!navigator.geolocation) return alert('Location is not supported on this device.')
    navigator.geolocation.getCurrentPosition(
      (p) => update(p.coords.latitude, p.coords.longitude),
      () => alert('Could not get your location. Tap the map to set it instead.')
    )
  }

  return (
    <div className="space-y-3">
      <button type="button" onClick={useMyLocation} className="btn-ghost">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
        </svg>
        Use my current location
      </button>

      <div className="h-72 w-full overflow-hidden rounded-2xl border border-gray-300/60 sm:h-80">
        <Map
          defaultCenter={pos || DEFAULT_CENTER}
          center={pos || undefined}
          defaultZoom={12}
          mapId="DEMO_MAP_ID"
          colorScheme="DARK"
          gestureHandling="greedy"
          restriction={{ latLngBounds: ZIMBABWE_BOUNDS, strictBounds: true }}
          onClick={(e) => e.detail.latLng && update(e.detail.latLng.lat, e.detail.latLng.lng)}
        >
          {pos && (
            <AdvancedMarker
              position={pos}
              draggable
              onDragEnd={(e) => update(e.latLng.lat(), e.latLng.lng())}
            />
          )}
        </Map>
      </div>

      <p className="text-sm text-gray-600">
        {pos ? address || 'Location set. You can drag the pin to adjust it.' : 'Tap the map to mark where the problem is.'}
      </p>
    </div>
  )
}

export default function LocationPicker({ onChange }) {
  return (
    <APIProvider apiKey={process.env.REACT_APP_GOOGLE_MAPS_API_KEY}>
      <Picker onChange={onChange} />
    </APIProvider>
  )
}
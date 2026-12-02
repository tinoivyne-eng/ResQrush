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
    <div className="space-y-2">
      <button type="button" onClick={useMyLocation}
        className="rounded bg-blue-600 px-3 py-2 text-white">
        Use my current location
      </button>

      <div className="h-80 w-full overflow-hidden rounded border">
        <Map
          defaultCenter={pos || DEFAULT_CENTER}
          center={pos || undefined}
          defaultZoom={12}
          mapId="DEMO_MAP_ID"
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
        {pos ? address || 'Location set' : 'Tap the map to mark where the problem is.'}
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
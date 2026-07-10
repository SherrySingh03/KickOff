import type { Venue } from '@/types'

export const venues: Venue[] = [
  {
    id: 'metlife',
    name: 'MetLife Stadium',
    city: 'East Rutherford, New Jersey',
    country: 'USA',
    lat: 40.8135,
    lng: -74.0745,
    parking: {
      available: true,
      note:
        "No overnight parking on the Sports Complex grounds. Accessible parking is in Lots E, F, and G and requires a valid state-issued ADA plate or hang tag displayed with the tag owner in the vehicle. To avoid stadium-area traffic, park at Edison Park Fast at Secaucus Junction (about 1,100 spaces) and ride NJ Transit rail in.",
    },
    transit: [
      {
        mode: 'rail',
        label: 'NJ Transit Meadowlands Rail Line',
        fromPoint: 'Secaucus Junction',
        toPoint: 'Sports Complex Station',
        rideDurationMin: 10,
        note:
          'Rail service begins about 5 hours before kickoff and continues for about 3 hours after the match ends. The ride from Secaucus Junction takes roughly 10 minutes.',
      },
      {
        mode: 'bus',
        label: 'Coach USA 351 Meadowlands Express',
        fromPoint: 'Port Authority Bus Terminal, New York City',
        toPoint: 'MetLife Sports Complex',
        note:
          'Starts about 2.5 hours before kickoff, keeps boarding until 30 minutes after kickoff, and continues running for about 1 hour after the final whistle.',
      },
    ],
    gates: [
      {
        id: 'metlife-gate',
        label: 'MetLife Gate (accessible entrance)',
        lat: 40.8132,
        lng: -74.0739,
        note:
          'Accessible pathways lead from Lots E, F, and G to the MetLife Gate area; traffic and parking staff direct guests with limited mobility to designated drop-off zones.',
      },
    ],
    prohibitedItems: ['Backpacks', 'Camera bags', 'Non-clear bags or totes larger than a small clutch'],
    permittedNotes: [
      'One clear bag per person, 12"x6"x12" (30.5cm x 15cm x 30.5cm) or smaller',
      'A small clutch or purse is allowed if it does not exceed the clear-bag size limit',
      'Medical bags are permitted after inspection at the gate',
    ],
    accessibility: [
      'Accessible entrances at all major gates',
      "Two sensory pods for reducing sensory overload: HCLTech Elevator Lobby (Plaza Level) and Moody's Elevator Lobby (third floor)",
      'Sensory bags with noise-cancelling headphones, fidget toys, and weighted lap pads are available for checkout at any Guest Service Booth or Concierge Desk',
    ],
    timingGuidance: {
      arriveMinutesBefore: 120,
      postMatchNote:
        'NJ Transit rail service keeps running for about 3 hours after the match ends, so there is no need to rush for the last train.',
    },
    amenities: [
      {
        type: 'accessibility',
        label: 'Guest Service Booths',
        note: 'Located throughout the stadium; staff can arrange sensory bags and mobility assistance.',
      },
    ],
    typicalArrival: { heaviestStartMinutesBefore: 60, heaviestEndMinutesBefore: 45 },
    modeled: true,
    sources: [
      'https://www.metlifestadium.com/plan-your-visit/a-z-guide',
      'https://www.metlifestadium.com/plan-your-visit/parking-tailgating/general-event-parking',
    ],
  },
  {
    id: 'azteca',
    name: 'Estadio Azteca',
    city: 'Mexico City, Mexico',
    country: 'Mexico',
    lat: 19.3029,
    lng: -99.1505,
    parking: {
      available: true,
      note:
        'No general public parking near the stadium is recommended for matchdays — public transit is strongly preferred. On-site venue-operated parking opens 4 hours before events, at published rates of roughly MXN 120 for cars/motorcycles, MXN 360 for minibuses, and MXN 480 for buses.',
    },
    transit: [
      {
        mode: 'rail',
        label: 'Tren Ligero (light rail) to Estadio Azteca station',
        fromPoint: 'Tasqueña (transfer from Metro Line 2)',
        toPoint: 'Estadio Azteca station',
        note:
          "The Estadio Azteca light rail station connects directly to the venue's concourses and access ramps. Trains run roughly every 10 minutes, more frequently on event days.",
      },
    ],
    gates: [
      {
        id: 'azteca-main-access',
        label: 'Tren Ligero concourse access ramp',
        lat: 19.3033,
        lng: -99.1512,
        note: 'Direct ramp access from the Estadio Azteca light rail station platform into the venue concourse.',
      },
    ],
    prohibitedItems: [
      'Outside food or drink',
      'Bottles',
      'Umbrellas',
      'Strollers',
      'Laser pointers',
      'Fireworks',
      'Weapons',
    ],
    permittedNotes: ['Smoking and vaping are not permitted inside the venue.'],
    accessibility: [
      'Access ramps to seating areas',
      'Mapped accessible ("handicap") seating locations',
      'Early arrival is recommended to secure proximity parking and allow extra time for assisted entry',
    ],
    timingGuidance: {
      arriveMinutesBefore: 150,
      postMatchNote:
        'Mexico City sits roughly 2,240m (7,350 ft) above sea level. Fans arriving from lower elevations may notice shortness of breath on the walk to transit after the match — pace yourself and use venue first-aid stations if needed.',
    },
    amenities: [
      {
        type: 'firstaid',
        label: 'High-altitude advisory',
        note:
          "Mexico City's elevation (about 2,240m / 7,350 ft) can cause shortness of breath for visitors from lower elevations. First-aid stations are available throughout the venue.",
      },
    ],
    typicalArrival: { heaviestStartMinutesBefore: 75, heaviestEndMinutesBefore: 60 },
    modeled: true,
    sources: [
      'https://mexicocity.cdmx.gob.mx/e/getting-around/guia-de-movilidad-para-el-estadio-ciudad-de-mexico/?lang=en',
      'https://mexicocitystadium.com/directions.html',
    ],
  },
  {
    id: 'bmo-field',
    name: 'BMO Field',
    city: 'Toronto, Ontario',
    country: 'Canada',
    lat: 43.6332,
    lng: -79.4185,
    parking: {
      available: true,
      note:
        'On-site parking is limited; Exhibition Place surface lots serve the venue, with accessible parking specifically in Lot 2, just south of Gate 3. Transit is strongly recommended over driving.',
    },
    transit: [
      {
        mode: 'rail',
        label: 'GO Transit (Lakeshore East–West lines)',
        fromPoint: 'Union Station',
        toPoint: 'Exhibition GO Station',
        note: 'Exhibition GO Station is one stop west of Union Station and sits just outside the BMO Field grounds.',
      },
      {
        mode: 'rail',
        label: 'TTC streetcar (509 Harbourfront / 511 Bathurst)',
        fromPoint: 'Downtown Toronto',
        toPoint: 'Exhibition Loop',
        note: 'Both streetcar lines stop at Exhibition Loop, a short walk from the stadium gates.',
      },
    ],
    gates: [
      {
        id: 'gate-3',
        label: 'Gate 3 (near accessible parking)',
        lat: 43.6329,
        lng: -79.4192,
        note: 'Closest gate to the accessible parking in Exhibition Place Lot 2.',
      },
    ],
    prohibitedItems: [
      'Non-clear bags larger than a small clutch',
      'Bags exceeding 30.5cm x 16cm x 30.5cm (12"x6"x12")',
    ],
    permittedNotes: [
      'Clear plastic, vinyl, or PVC bags up to 30.5cm x 16cm x 30.5cm (12"x6"x12")',
      'A 3.8L (1 gallon) clear plastic freezer/ziplock-style bag is also permitted',
      'Small clutch bags up to 16.5cm x 11.5cm (6.5"x4.5"), with or without a strap',
      "Bags that don't meet this policy for medical or other reasons are allowed after contacting venue security for inspection",
    ],
    accessibility: [
      'Accessible parking in Exhibition Place Lot 2, just south of Gate 3',
      'Sensory bags available at every event through the Fan Services team; pre-arrange ahead of time or request on arrival',
      'Text-based fan assistance available during events',
    ],
    timingGuidance: {
      arriveMinutesBefore: 90,
      postMatchNote:
        'GO trains and TTC streetcars both stop within a short walk of the gates, so post-match egress is generally quicker here than at car-dependent venues.',
    },
    amenities: [
      {
        type: 'accessibility',
        label: 'Fan Services',
        note: 'Text (647) 933-5354 during events for accessibility or other on-site assistance.',
      },
    ],
    typicalArrival: { heaviestStartMinutesBefore: 45, heaviestEndMinutesBefore: 30 },
    modeled: true,
    sources: ['https://www.bmofield.com/plan-your-visit/direction-parking', 'https://www.bmofield.com/accessibility'],
  },
]

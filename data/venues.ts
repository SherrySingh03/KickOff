import type { Venue } from '@/types'

export const venues: Venue[] = [
  {
    id: 'metlife',
    name: 'MetLife Stadium',
    city: 'East Rutherford, New Jersey',
    country: 'USA',
    timezone: 'America/New_York',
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
      'A small non-clear clutch or purse is allowed if it is 4.5"x6.5" (11.4cm x 16.5cm) or smaller',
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
      'https://www.newyorkjets.com/news/parking-faq',
    ],
  },
  {
    id: 'azteca',
    name: 'Estadio Azteca',
    city: 'Mexico City, Mexico',
    country: 'Mexico',
    timezone: 'America/Mexico_City',
    lat: 19.3029,
    lng: -99.1505,
    parking: {
      available: true,
      note:
        'No general public parking near the stadium is recommended for matchdays — public transit is strongly preferred. On-site venue-operated parking opens 4 hours before events, at a published rate of roughly MXN 100-120.',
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
    timezone: 'America/Toronto',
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
  {
    id: 'att-stadium',
    name: 'AT&T Stadium',
    city: 'Arlington, Texas',
    country: 'USA',
    timezone: 'America/Chicago',
    lat: 32.7478,
    lng: -97.0928,
    parking: {
      available: true,
      note:
        'About 12,000 parking spaces across 15 numbered lots at the stadium itself, plus additional lettered lots near the Globe Life Field/Rangers ballpark complex used on event days. RV parking is available in Silver Lot 14. For tournament matches, stadium parking is being sold in advance through JustPark rather than at the gate, per the official event page — arrive with a prepaid pass.',
    },
    transit: [
      {
        mode: 'rail',
        label: 'Trinity Railway Express (TRE) to CentrePort/DFW Airport Station',
        fromPoint: 'Dallas Victory Station or Fort Worth Central Station',
        toPoint: 'CentrePort/DFW Airport Station',
        rideDurationMin: 90,
        note:
          'The official host-committee guidance for the tournament says to expect roughly 1.5 hours of travel time from downtown Dallas or Fort Worth to CentrePort/DFW Airport Station, the closest rail stop to the stadium. Trains run for several hours before kickoff, with the last train departing about 3 hours after the match ends.',
      },
      {
        mode: 'shuttle',
        label: 'Complimentary match-day shuttle from CentrePort',
        fromPoint: 'CentrePort/DFW Airport Station bus hub',
        toPoint: 'AT&T Stadium',
        note:
          'Free charter buses run from the CentrePort rail hub starting about 5 hours before kickoff and continuing for a few hours after the match; a valid match ticket is required, plus about a 10-minute walk to the stadium from the drop-off point.',
      },
    ],
    gates: [
      {
        id: 'entry-a',
        label: 'Entry A (northwest corner, elevator access)',
        lat: 32.7478,
        lng: -97.0928,
        note:
          'Named entry serving all guests, nearest the north-side ADA drop-off zone in Lot 1 (Randol Mill Road). No gate-specific coordinates are published, so this uses the stadium\'s overall location.',
      },
    ],
    prohibitedItems: [
      'Backpacks (even small ones)',
      'Purses/bags/containers larger than a small clutch',
      'Coolers, briefcases, camera bags, cinch bags, luggage, computer bags, binocular cases, seat cushions',
      'Outside food and drink',
      'Weapons of any kind, including firearms and knives',
      'Hard-sided or reusable water bottles',
    ],
    permittedNotes: [
      'Clear plastic/vinyl/PVC tote bag up to 12"x6"x12"',
      'Small clutch/wristlet purse (clear or not) up to 4.5"x6.5", with or without a strap',
      'One-gallon clear resealable plastic freezer bag',
      'One soft, factory-sealed, disposable 20oz (590ml) plastic water bottle per person — a tournament-wide rule applying at all US/Canada venues, per official event guidance',
    ],
    accessibility: [
      'Wheelchair and companion seating on all stadium levels',
      'ADA passenger drop-off/pick-up zones at north-side Lot 1 (Randol Mill Road) and south-side Lot 6 (Cowboys Way)',
      'Power-assisted entry doors and public elevators at Entries A, E, F, and K',
      'Sensory rooms for overstimulated guests (the stadium\'s own pages differ on the exact count, published as either three or six)',
      'Mobile assisted-listening captioning, plus handheld English/Spanish play-by-play devices at Guest Services booths',
    ],
    timingGuidance: {
      arriveMinutesBefore: 120,
      postMatchNote:
        'The TRE\'s last train departs about 3 hours after the match ends, and the complimentary stadium shuttle keeps running for a couple of hours after the final whistle as well.',
    },
    amenities: [
      {
        type: 'firstaid',
        label: 'Medical Stations',
        note: 'Five medical locations throughout the facility, staffed by EMTs with defibrillators on hand.',
      },
      {
        type: 'accessibility',
        label: 'Guest Services Booths',
        note:
          'Booths on the concourse behind Sections 219, 244, 420, and 451 help with directions, lost and found, and disability accommodations.',
      },
    ],
    typicalArrival: { heaviestStartMinutesBefore: 90, heaviestEndMinutesBefore: 30 },
    modeled: true,
    sources: [
      'https://attstadium.com/stadium-info/parking/',
      'https://attstadium.com/stadium-info/bags/',
      'https://attstadium.com/stadium-info/a-to-z-guide/',
      'https://attstadium.com/stadium-info/accessibility/',
      'https://www.dallasfwc26.com/dallas-2026/getting-around/',
      'https://ridetrinitymetro.org/thecup/',
    ],
  },
  {
    id: 'mercedes-benz-stadium',
    name: 'Mercedes-Benz Stadium',
    city: 'Atlanta, Georgia',
    country: 'USA',
    timezone: 'America/New_York',
    lat: 33.7554,
    lng: -84.4,
    parking: {
      available: true,
      note:
        'Official event parking is cashless and sold in advance through the stadium\'s own portal, covering 11 official lots including the Red Deck and Silver Deck of the Georgia World Congress Center. The official site does not publish fixed rates for tournament matches and instead directs fans to its parking portal for pricing.',
    },
    transit: [
      {
        mode: 'rail',
        label: 'MARTA Rail (Blue/Green Line) to Vine City or SEC District Station',
        fromPoint: 'Five Points / Downtown Atlanta',
        toPoint: 'Vine City Station or SEC District Station',
        note:
          'MARTA\'s own stadium page identifies Vine City and SEC District (formerly the Georgia Dome/CNN Center stop) as the stations used for stadium events, with extra staff on event days and a covered pedestrian bridge connecting the Vine City exit to the stadium.',
      },
      {
        mode: 'rideshare',
        label: 'Rideshare pickup/drop-off',
        fromPoint: 'Designated rideshare zone',
        toPoint: 'Stadium gates',
        note:
          'Official zones: Zone 1 (GWCC Bus Lane C, Northside Drive) for guests exiting Gate 1, and Zone 2 (Broad St between Trinity and Mitchell) for guests exiting Gates 2–4 — both about a 10-minute walk to the gates.',
      },
    ],
    gates: [
      {
        id: 'gate-1',
        label: 'Gate 1 (off Northside Drive, ADA accessible)',
        lat: 33.7554,
        lng: -84.4,
        note:
          'Listed on the official Fan Guidelines page as an ADA-accessible entry point. No gate-specific coordinates are published, so this uses the stadium\'s overall location.',
      },
    ],
    prohibitedItems: [
      "Bags that don't meet the clear-bag policy (clear plastic/vinyl/PVC, max 12in x 6in x 12in)",
      'Bottles, cans, glass, and other outside beverage containers',
      'Cameras with a lens exceeding 6 inches, or non-compliant camera bags',
      'Chairs, booster seats, stools, or other seating devices',
      'Strollers — specifically not permitted for this tournament semi-final, per the official event page',
    ],
    permittedNotes: [
      'Clear bags (plastic/vinyl/PVC) up to 12in x 6in x 12in, including clear backpacks/fanny packs/cinch bags; one-gallon clear freezer bags are allowed',
      'One small non-clear bag up to 4.5in x 6.5in in addition to a clear bag',
      'Stadium recommends not bringing a bag at all for the fastest entry',
    ],
    accessibility: [
      'Wheelchair and companion accessible seating at every level',
      'Sensory Room (KultureCity partnership), a curated space for guests who may become overstimulated — available at Guest Services Centers on a first-come, first-served basis in 15-minute increments',
      'Complimentary sensory kits (noise-reducing headphones, fidget items) available at Guest Services Centers',
      'Mobility Ambassadors provide wheelchair escort service from entry to seat and back',
      'Complimentary assistive listening devices at Guest Services near Sections 116 and 244',
    ],
    timingGuidance: {
      arriveMinutesBefore: 180,
      postMatchNote:
        'MARTA has historically added personnel and extra trains at Vine City and SEC District station for major stadium events, though no schedule specific to this match was published at research time.',
    },
    amenities: [
      {
        type: 'accessibility',
        label: 'Sensory Room',
        note: 'KultureCity-partnered sensory room, available at Guest Services Centers on a first-come, first-served basis in 15-minute increments.',
      },
      {
        type: 'firstaid',
        label: 'First Aid Stations',
        note:
          'Three locations: 100 Concourse Section 133, 200 Concourse Section 243, 300 Concourse Section 345. Medical assistance line: (470) 341-5020.',
      },
    ],
    typicalArrival: { heaviestStartMinutesBefore: 90, heaviestEndMinutesBefore: 30 },
    modeled: true,
    sources: [
      'https://www.mercedesbenzstadium.com/guidelines',
      'https://www.mercedesbenzstadium.com/a-to-z-guide',
      'https://www.mercedesbenzstadium.com/parking-and-transportation',
      'https://www.mercedesbenzstadium.com/accessibility',
      'https://www.mercedesbenzstadium.com/events/fifa-world-cup-26-tm---semi-final',
      'https://itsmarta.com/mercedes-benz-stadium.aspx',
    ],
  },
  {
    id: 'hard-rock-stadium',
    name: 'Hard Rock Stadium',
    city: 'Miami Gardens, Florida',
    country: 'USA',
    timezone: 'America/New_York',
    lat: 25.9581,
    lng: -80.2389,
    parking: {
      available: true,
      note:
        'Official stadium parking is cashless and reservation-based, sold via Ticketmaster/the official vendor in color-coded lots. For tournament matches, parking must be pre-purchased through the official event channels rather than bought at the gate.',
    },
    transit: [
      {
        mode: 'bus',
        label: 'Metrorail to Earlington Heights, then Metrobus Route 297 (Hard Rock Stadium Express)',
        fromPoint: 'Earlington Heights Metrorail Station',
        toPoint: 'Hard Rock Stadium',
        note:
          'Miami-Dade County runs this limited-stop express bus timed to games: the first bus arrives at the stadium 2 hours before kickoff, running every 15 minutes; afterward, buses run southbound only back toward Earlington Heights.',
      },
      {
        mode: 'shuttle',
        label: 'Miami Game Day Express (official free tournament shuttle)',
        fromPoint:
          'Four official hubs: Seminole Hard Rock Hotel & Casino (Hollywood), Golden Glades Multimodal Transit Center, Calder Casino (Miami Gardens), and the Aventura Brightline Station',
        toPoint: 'Hard Rock Stadium',
        note:
          'Free, roundtrip, first-come-first-served for verified match ticket holders. The first shuttle departs each hub 3.5 hours before kickoff; return service begins immediately after the final whistle and continues for about 2 hours.',
      },
    ],
    gates: [
      {
        id: 'gate-1a',
        label: 'Gate 1A',
        lat: 25.9581,
        lng: -80.2389,
        note:
          'Named entrance referenced in the official ADA parking policy as a check-in point for accessible parking. No gate-specific coordinates are published, so this uses the stadium\'s overall location.',
      },
    ],
    prohibitedItems: [
      'Bags exceeding 12"x6"x12" that are not clear plastic/vinyl/PVC',
      'Non-clear small bags/clutches larger than 4.5"x6.5"',
      'Backpacks, oversized purses, laptop bags, duffel bags, camera cases, coolers',
      'Outside food and drink',
      'Smoking and vaping — strictly prohibited inside the venue per official tournament game-day guidance',
    ],
    permittedNotes: [
      'One clear plastic, vinyl, or PVC bag no larger than 12"x6"x12", or one one-gallon clear ziplock bag',
      'One small clutch/fanny pack no larger than 4.5"x6.5" (does not need to be clear)',
      'Factory-sealed plastic water bottles of 20oz or less',
      'Guests with non-compliant bags can use paid bag check near Gates 3, 5, 8, and 14',
    ],
    accessibility: [
      'Wheelchair-accessible and ambulatory seating published across numerous sections at every level',
      'Sensory Room (Dan Marino Foundation and Bose Corporation partnership) at Section 153 — private, air-conditioned quiet space with padded floor/walls and noise-canceling headsets',
      'Nursing Room at Section 153 with private seating, changing table, and vanity sink',
      'Wheelchair escorts available from stadium gates to seating from gate-opening through about 30 minutes after the event ends',
      'Hearing amplification devices available at Guest Experience Headquarters with photo ID deposit',
    ],
    timingGuidance: {
      arriveMinutesBefore: 180,
      postMatchNote:
        'The free Miami Game Day Express shuttle return service begins immediately after the final whistle and runs for about 2 hours; Metrobus Route 297 also runs back toward Earlington Heights after the match.',
    },
    amenities: [
      {
        type: 'accessibility',
        label: 'Sensory Room',
        note:
          'Quiet, air-conditioned sensory room at Section 153 for guests with sensory sensitivities, made possible by Altec Lansing.',
      },
      {
        type: 'firstaid',
        label: 'First Aid Stations',
        note:
          'Published locations at Sections 104, 218, and 346; guests can also text (305) 623-6400 describing their issue and location.',
      },
    ],
    typicalArrival: { heaviestStartMinutesBefore: 120, heaviestEndMinutesBefore: 30 },
    modeled: true,
    sources: [
      'https://www.hardrockstadium.com/stadium-policy/',
      'https://www.hardrockstadium.com/parking/',
      'https://www.hardrockstadium.com/accessibility/',
      'https://www.hardrockstadium.com/faq-items/ada-accessible-parking/',
      'https://www.hardrockstadium.com/faq-items/gate-opening-times/',
      'https://www.hardrockstadium.com/faq-items/sensory-room/',
      'https://www.hardrockstadium.com/faq-items/first-aid/',
      'https://www.miamidade.gov/global/news-item.page?Mduid_news=news1509393998431105',
      'https://miamifwc26.com/miami-game-day-express-shuttle/',
    ],
  },
]

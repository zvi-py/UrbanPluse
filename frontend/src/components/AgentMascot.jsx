import React from 'react'

/**
 * AgentMascot.jsx
 * 3D Clay / Vinyl Toy Mascot Character Component
 * Recreates the exact cute antenna character from the user reference image
 * in the 4 respective theme colors:
 * - Traffic Agent: WINE (#930400)
 * - Event Agent: STRAWBERRY (#F9D1D9 / #9A243F)
 * - Student Agent: HEAVENLY (#95BAEB / #265B9A)
 * - Environmental Agent: MATCHA (#838F58 / #5D673B)
 *
 * Poses matching the 4 reference image poses:
 * - 'alert' (main forward standing with folded chubby hands)
 * - 'wave' (top-right pose: waving right hand, smiling happy crescent eyes)
 * - 'curious' (middle-right pose: tilted head looking up-right, wide curious eyes)
 * - 'sleep' (bottom-right pose: lying flat on tummy as a cute marshmallow puddle)
 */

export default function AgentMascot({
  agent = 'traffic', // 'traffic'/'rover' | 'events'/'scout' | 'student'/'scholar' | 'environment'/'guardian'
  size = 120,
  pose = 'default', // 'default' | 'alert' | 'wave' | 'curious' | 'sleep'
  className = '',
  interactive = true,
  animated = true,
  useImage = true,
  tilt = 0,
}) {
  const [imgError, setImgError] = React.useState(false)

  const MASCOT_IMG_MAP = {
    traffic: '/mascot-art/rover.png',
    rover: '/mascot-art/rover.png',
    events: '/mascot-art/scout.png',
    scout: '/mascot-art/scout.png',
    student: '/mascot-art/scholar.png',
    scholar: '/mascot-art/scholar.png',
    environment: '/mascot-art/guardian.png',
    guardian: '/mascot-art/guardian.png',
  }
  // Exact color specifications matching user reference cards
  const configs = {
    traffic: {
      name: 'Traffic Rover',
      role: 'Transit Intelligence',
      bodyBase: '#930400',       // WINE
      bodyLight: '#C9201A',      // Soft 3D specular highlight
      bodyShadow: '#550200',     // Deep clay ambient occlusion
      faceplate: '#FFF7E6',      // Warm milk faceplate
      faceShadow: '#E6DCC5',
      antennaBall: '#BD1510',
      accentColor: '#930400',
      tag: 'WINE · #930400',
    },
    events: {
      name: 'Gathering Scout',
      role: 'Civic & Campus Fests',
      bodyBase: '#F9D1D9',       // STRAWBERRY
      bodyLight: '#FFF5F7',      // Soft highlight
      bodyShadow: '#E099A7',     // Blush clay shadow
      faceplate: '#FFFDF8',      // Warm cream
      faceShadow: '#E8DFD5',
      antennaBall: '#F2AAB9',
      accentColor: '#9A243F',
      tag: 'STRAWBERRY · #F9D1D9',
    },
    student: {
      name: 'Scholar Matcher',
      role: 'Collegiate Peer Network',
      bodyBase: '#95BAEB',       // HEAVENLY
      bodyLight: '#CDE1FC',      // Soft sky highlight
      bodyShadow: '#5C8DC8',     // Azure clay shadow
      faceplate: '#FFFDF9',      // Warm milk
      faceShadow: '#DFE2DD',
      antennaBall: '#7DAAE2',
      accentColor: '#265B9A',
      tag: 'HEAVENLY · #95BAEB',
    },
    environment: {
      name: 'Eco Guardian',
      role: 'Campus Climate & Study Spots',
      bodyBase: '#838F58',       // MATCHA
      bodyLight: '#A7B576',      // Matcha soft specular
      bodyShadow: '#525B34',     // Deep olive clay shadow
      faceplate: '#FFF9EE',      // Warm milk
      faceShadow: '#DDD5C4',
      antennaBall: '#93A163',
      accentColor: '#525B34',
      tag: 'MATCHA · #838F58',
    },
  }

  const cfg = configs[agent] || configs.traffic

  // Resolve pose based on agent personality if 'default'
  const resolvedPose = pose === 'default'
    ? (agent === 'events' ? 'wave' : agent === 'environment' ? 'sleep' : agent === 'student' ? 'curious' : 'alert')
    : pose

  return (
    <div
      className={`agent-mascot-wrapper ${animated ? 'mascot-alive' : ''} ${className}`}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        userSelect: 'none',
        transform: tilt ? `rotate(${tilt}deg)` : undefined,
        transition: 'transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1)',
        cursor: interactive ? 'pointer' : 'default',
      }}
    >
      <style>{`
        @keyframes mascotBobFloat {
          0%, 100% { transform: translateY(0px) scale(1, 1); }
          50% { transform: translateY(-5px) scale(1.015, 0.985); }
        }
        @keyframes mascotBlinkEyes {
          0%, 93%, 100% { transform: scaleY(1); }
          95%, 97% { transform: scaleY(0.08); }
        }
        @keyframes mascotAntennaSpring {
          0%, 100% { transform: rotate(0deg); }
          30% { transform: rotate(4deg); }
          70% { transform: rotate(-3deg); }
        }
        @keyframes mascotWaveArm {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(-14deg); }
        }
        .agent-mascot-wrapper.mascot-alive .mascot-float-group {
          animation: mascotBobFloat 3.8s ease-in-out infinite;
        }
        .agent-mascot-wrapper.mascot-alive .mascot-eyes-blink {
          transform-origin: center;
          animation: mascotBlinkEyes 4.6s ease-in-out infinite;
        }
        .agent-mascot-wrapper.mascot-alive .mascot-antenna-spring {
          transform-origin: 98px 46px;
          animation: mascotAntennaSpring 5.2s ease-in-out infinite;
        }
        .agent-mascot-wrapper.mascot-alive .mascot-arm-waving {
          transform-origin: 146px 110px;
          animation: mascotWaveArm 1.4s ease-in-out infinite;
        }
        .agent-mascot-wrapper:hover .mascot-float-group {
          transform: translateY(-8px) scale(1.05);
          transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
      `}</style>

      {useImage && !imgError && MASCOT_IMG_MAP[agent] ? (
        <img
          src={MASCOT_IMG_MAP[agent]}
          alt={cfg.name}
          draggable={false}
          onError={() => setImgError(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            objectPosition: '50% 100%',
            display: 'block',
            pointerEvents: 'none',
            userSelect: 'none',
            filter: 'drop-shadow(0 4px 10px rgba(0, 0, 0, 0.16))',
          }}
        />
      ) : (
        <svg
          viewBox="0 0 200 200"
          width={size}
          height={size}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ overflow: 'visible' }}
        >
        <defs>
          {/* Body 3D Clay Spherical Gradient */}
          <radialGradient id={`mascotBody-${agent}`} cx="38%" cy="28%" r="72%">
            <stop offset="0%" stopColor={cfg.bodyLight} />
            <stop offset="42%" stopColor={cfg.bodyBase} />
            <stop offset="85%" stopColor={cfg.bodyShadow} />
            <stop offset="100%" stopColor={cfg.bodyShadow} />
          </radialGradient>

          {/* Antenna Ball 3D Gradient */}
          <radialGradient id={`antennaGrad-${agent}`} cx="32%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
            <stop offset="28%" stopColor={cfg.bodyLight} />
            <stop offset="65%" stopColor={cfg.antennaBall} />
            <stop offset="100%" stopColor={cfg.bodyShadow} />
          </radialGradient>

          {/* Faceplate Smooth Matte Velvet Gradient */}
          <radialGradient id={`faceGrad-${agent}`} cx="44%" cy="32%" r="62%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="78%" stopColor={cfg.faceplate} />
            <stop offset="100%" stopColor={cfg.faceShadow} />
          </radialGradient>

          {/* Arm / Limb Clay Gradient */}
          <radialGradient id={`armGrad-${agent}`} cx="32%" cy="28%" r="70%">
            <stop offset="0%" stopColor={cfg.bodyLight} />
            <stop offset="55%" stopColor={cfg.bodyBase} />
            <stop offset="100%" stopColor={cfg.bodyShadow} />
          </radialGradient>

          {/* Clay Soft Shadow Filter */}
          <filter id={`clayShadow-${agent}`} x="-20%" y="-15%" width="140%" height="135%">
            <feDropShadow dx="0" dy="7" stdDeviation="5.5" floodColor={cfg.bodyShadow} floodOpacity="0.28" />
          </filter>
        </defs>

        {/* ======================================================== */}
        {/* POSE 4: SLEEP / PUDDLE POSE (Bottom-Right Reference Image) */}
        {/* ======================================================== */}
        {resolvedPose === 'sleep' ? (
          <g className="mascot-float-group">
            {/* Ground contact shadow */}
            <ellipse cx="100" cy="184" rx="72" ry="10" fill="#181212" opacity="0.12" />

            {/* Flat puddle body (relaxed, lying flat on belly) */}
            <path
              d="
                M 34 165
                C 34 135, 60 102, 100 102
                C 140 102, 166 135, 166 165
                C 166 178, 150 182, 100 182
                C 50 182, 34 178, 34 165
                Z
              "
              fill={`url(#mascotBody-${agent})`}
              filter={`url(#clayShadow-${agent})`}
            />

            {/* Back Antenna (angled back relaxed) */}
            <g className="mascot-antenna-spring" style={{ transformOrigin: '128px 105px' }}>
              <path
                d="M 124 104 C 130 92, 134 84, 138 78 C 141 80, 140 88, 132 106 Z"
                fill={cfg.bodyBase}
              />
              <circle
                cx="140"
                cy="76"
                r="10.5"
                fill={`url(#antennaGrad-${agent})`}
                filter={`url(#clayShadow-${agent})`}
              />
              <circle cx="138" cy="74" r="2.8" fill="#FFFFFF" opacity="0.75" />
            </g>

            {/* Faceplate on flat body */}
            <path
              d="
                M 56 160
                C 56 128, 72 116, 100 116
                C 128 116, 144 128, 144 160
                C 144 172, 128 175, 100 175
                C 72 175, 56 172, 56 160
                Z
              "
              fill={`url(#faceGrad-${agent})`}
            />

            {/* Peaceful Sleeping Eyes (-_-) */}
            <g>
              <path
                d="M 78 148 C 82 153, 90 153, 94 148"
                stroke="#2A301E"
                strokeWidth="3.6"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M 106 148 C 110 153, 118 153, 122 148"
                stroke="#2A301E"
                strokeWidth="3.6"
                strokeLinecap="round"
                fill="none"
              />
              {/* Cute little resting smile */}
              <path
                d="M 97 160 C 99 162, 101 162, 103 160"
                stroke="#2A301E"
                strokeWidth="2.2"
                strokeLinecap="round"
                fill="none"
              />
            </g>

            {/* Cute chubby paws resting flat on the ground */}
            <ellipse
              cx="44"
              cy="172"
              rx="15"
              ry="10"
              fill={`url(#armGrad-${agent})`}
              filter={`url(#clayShadow-${agent})`}
            />
            <ellipse
              cx="156"
              cy="172"
              rx="15"
              ry="10"
              fill={`url(#armGrad-${agent})`}
              filter={`url(#clayShadow-${agent})`}
            />
          </g>
        ) : (
          /* ======================================================== */
          /* POSES 1, 2, 3: UPRIGHT STANDING MASCOT                  */
          /* ======================================================== */
          <g
            className="mascot-float-group"
            transform={resolvedPose === 'curious' ? 'rotate(8 100 110)' : undefined}
          >
            {/* Ground Contact Drop Shadow */}
            <ellipse cx="100" cy="188" rx="55" ry="9" fill="#181212" opacity="0.1" />

            {/* --- Antenna Stalk & Ball --- */}
            <g className="mascot-antenna-spring">
              {/* Antenna Stalk with slight cute curve */}
              <path
                d="M 97 48 C 96 34, 91 23, 89 16 C 92 16, 96 22, 101 34 C 103 40, 102 48, 101 48 Z"
                fill={cfg.bodyBase}
              />
              {/* Spherical Antenna Ball */}
              <circle
                cx="88"
                cy="15"
                r="13"
                fill={`url(#antennaGrad-${agent})`}
                filter={`url(#clayShadow-${agent})`}
              />
              {/* Specular Glint */}
              <circle cx="85" cy="12" r="3.2" fill="#FFFFFF" opacity="0.8" />
            </g>

            {/* --- Main Chubby Clay Body (Marshmallow Pill with Stubby Feet) --- */}
            <path
              d="
                M 48 98
                C 48 54, 70 38, 100 38
                C 130 38, 152 54, 152 98
                C 152 142, 152 168, 146 178
                C 140 186, 126 186, 118 174
                C 112 164, 108 155, 100 155
                C 92 155, 88 164, 82 174
                C 74 186, 60 186, 54 178
                C 48 168, 48 142, 48 98
                Z
              "
              fill={`url(#mascotBody-${agent})`}
              filter={`url(#clayShadow-${agent})`}
            />

            {/* Top-Head Specular Clay Highlight */}
            <path
              d="M 68 54 C 80 43, 112 43, 128 52"
              stroke="#FFFFFF"
              strokeWidth="3.5"
              strokeLinecap="round"
              opacity="0.32"
            />

            {/* --- Faceplate: Smooth Milk / Cream Mask --- */}
            <path
              d="
                M 68 100
                C 68 72, 82 58, 100 58
                C 118 58, 132 72, 132 100
                C 132 125, 118 135, 100 135
                C 82 135, 68 125, 68 100
                Z
              "
              fill={`url(#faceGrad-${agent})`}
            />

            {/* --- Facial Expressions by Pose --- */}
            {resolvedPose === 'wave' && (
              /* Pose 2: Happy Smiling Crescent Eyes (^_^) + Blush */
              <g>
                <path
                  d="M 79 92 C 81 84, 91 84, 93 92"
                  stroke="#221A1A"
                  strokeWidth="4"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M 107 92 C 109 84, 119 84, 121 92"
                  stroke="#221A1A"
                  strokeWidth="4"
                  strokeLinecap="round"
                  fill="none"
                />
                {/* Cheerful Blush Ovals */}
                <ellipse cx="76" cy="103" rx="6.5" ry="4" fill="#F497A9" opacity="0.65" />
                <ellipse cx="124" cy="103" rx="6.5" ry="4" fill="#F497A9" opacity="0.65" />
              </g>
            )}

            {resolvedPose === 'curious' && (
              /* Pose 3: Tilted Curious Eyes + Dot Mouth */
              <g className="mascot-eyes-blink">
                {/* Left Eye looking up-right */}
                <ellipse cx="87" cy="95" rx="8" ry="12.5" fill="#182332" />
                <circle cx="85" cy="91" r="3.8" fill="#FFFFFF" />
                <circle cx="90" cy="99" r="1.6" fill="#FFFFFF" />

                {/* Right Eye */}
                <ellipse cx="115" cy="95" rx="8" ry="12.5" fill="#182332" />
                <circle cx="113" cy="91" r="3.8" fill="#FFFFFF" />
                <circle cx="118" cy="99" r="1.6" fill="#FFFFFF" />

                {/* Curious "o" mouth */}
                <circle cx="101" cy="114" r="2.8" fill="#182332" />
              </g>
            )}

            {resolvedPose === 'alert' && (
              /* Pose 1: Large Glossy Obsidian Eyes with Dual Highlights */
              <g className="mascot-eyes-blink">
                {/* Left Eye */}
                <ellipse cx="86" cy="96" rx="9" ry="13.5" fill="#1A1111" />
                <circle cx="83.5" cy="91.5" r="4.2" fill="#FFFFFF" />
                <circle cx="89.5" cy="101" r="1.8" fill="#FFFFFF" />

                {/* Right Eye */}
                <ellipse cx="114" cy="96" rx="9" ry="13.5" fill="#1A1111" />
                <circle cx="111.5" cy="91.5" r="4.2" fill="#FFFFFF" />
                <circle cx="117.5" cy="101" r="1.8" fill="#FFFFFF" />
              </g>
            )}

            {/* --- Chubby Limbs & Poses --- */}
            {resolvedPose === 'wave' ? (
              /* Waving Pose: Right arm waving up high, Left arm resting on belly */
              <g>
                {/* Left arm resting on belly */}
                <ellipse
                  cx="54"
                  cy="126"
                  rx="12"
                  ry="17"
                  transform="rotate(22 54 126)"
                  fill={`url(#armGrad-${agent})`}
                />
                {/* Right arm waving up with spring motion */}
                <g className="mascot-arm-waving">
                  <path
                    d="
                      M 148 108
                      C 158 96, 172 82, 170 72
                      C 167 65, 154 69, 145 84
                      C 140 92, 141 104, 144 112
                      Z
                    "
                    fill={`url(#armGrad-${agent})`}
                    filter={`url(#clayShadow-${agent})`}
                  />
                  {/* Motion marks */}
                  <path d="M 174 65 L 178 61" stroke={cfg.accentColor} strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M 182 73 L 188 73" stroke={cfg.accentColor} strokeWidth="2.5" strokeLinecap="round" />
                </g>
              </g>
            ) : (
              /* Standing Alert & Curious: Two chubby folded arms on belly */
              <g>
                {/* Left Arm Nub */}
                <ellipse
                  cx="55"
                  cy="128"
                  rx="13"
                  ry="18"
                  transform="rotate(26 55 128)"
                  fill={`url(#armGrad-${agent})`}
                />
                {/* Right Arm Nub */}
                <ellipse
                  cx="145"
                  cy="128"
                  rx="13"
                  ry="18"
                  transform="rotate(-26 145 128)"
                  fill={`url(#armGrad-${agent})`}
                />
              </g>
            )}
          </g>
        )}
      </svg>
      )}
    </div>
  )
}

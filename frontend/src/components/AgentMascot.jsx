import React from 'react'

/**
 * AgentMascot.jsx
 * 3D Clay / Vinyl Toy Mascot Character Component
 * Recreates the exact cute antenna character from the user reference image
 * in the 4 respective theme colors:
 * - Traffic Agent: WINE (#930400)
 * - Event Agent: STRAWBERRY (#F9D1D9 / #9A243F)
 * - Student Agent: HEAVENLY (#95BAEB / #265B9A)
 * - Environmental Agent: MATCHA (#838F58)
 */

export default function AgentMascot({
  agent = 'traffic', // 'traffic' | 'events' | 'student' | 'environment'
  size = 120,
  pose = 'default', // 'default' | 'wave' | 'curious' | 'sleep' | 'alert'
  className = '',
  interactive = true,
}) {
  // Color specifications matching user reference cards
  const configs = {
    traffic: {
      name: 'Transit Mascot',
      bodyBase: '#930400',       // WINE
      bodyLight: '#BD1510',      // Soft specular
      bodyShadow: '#610200',     // Clay ambient occlusion
      faceplate: '#FFF7E6',      // MILK
      antennaBall: '#B81814',
      accentColor: '#930400',
      tag: 'WINE · #930400',
    },
    events: {
      name: 'Gathering Mascot',
      bodyBase: '#F9D1D9',       // STRAWBERRY
      bodyLight: '#FFF0F3',      // Soft pink highlight
      bodyShadow: '#E5A9B5',     // Blush shadow
      faceplate: '#FFFDF9',      // Warm cream
      antennaBall: '#F4B6C3',
      accentColor: '#9A243F',
      tag: 'STRAWBERRY · #F9D1D9',
    },
    student: {
      name: 'Student Mascot',
      bodyBase: '#95BAEB',       // HEAVENLY
      bodyLight: '#C4DCFC',      // Soft sky highlight
      bodyShadow: '#6B9AD4',     // Azure shadow
      faceplate: '#FFFDF7',      // Warm cream
      antennaBall: '#80ACE5',
      accentColor: '#265B9A',
      tag: 'HEAVENLY · #95BAEB',
    },
    environment: {
      name: 'Eco Mascot',
      bodyBase: '#838F58',       // MATCHA
      bodyLight: '#A2B072',      // Matcha highlight
      bodyShadow: '#5D673B',     // Olive shadow
      faceplate: '#FFF9EE',      // Warm milk
      antennaBall: '#919E63',
      accentColor: '#5D673B',
      tag: 'MATCHA · #838F58',
    },
  }

  const cfg = configs[agent] || configs.traffic
  const resolvedPose = pose === 'default'
    ? (agent === 'events' ? 'wave' : agent === 'environment' ? 'sleep' : agent === 'student' ? 'curious' : 'alert')
    : pose

  return (
    <div
      className={`agent-mascot-container ${className}`}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        userSelect: 'none',
        filter: 'drop-shadow(0 8px 16px rgba(0, 0, 0, 0.08))',
        transition: 'transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)',
        cursor: interactive ? 'pointer' : 'default',
      }}
    >
      <svg
        viewBox="0 0 200 200"
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ overflow: 'visible' }}
      >
        <defs>
          {/* Body 3D Clay Gradient */}
          <radialGradient id={`mascotBody-${agent}`} cx="40%" cy="30%" r="75%">
            <stop offset="0%" stopColor={cfg.bodyLight} />
            <stop offset="55%" stopColor={cfg.bodyBase} />
            <stop offset="100%" stopColor={cfg.bodyShadow} />
          </radialGradient>

          {/* Antenna Ball 3D Gradient */}
          <radialGradient id={`antennaGrad-${agent}`} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.8" />
            <stop offset="25%" stopColor={cfg.bodyLight} />
            <stop offset="70%" stopColor={cfg.antennaBall} />
            <stop offset="100%" stopColor={cfg.bodyShadow} />
          </radialGradient>

          {/* Faceplate Soft Velvet Gradient */}
          <radialGradient id={`faceGrad-${agent}`} cx="45%" cy="35%" r="60%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="80%" stopColor={cfg.faceplate} />
            <stop offset="100%" stopColor="#F0E8D8" />
          </radialGradient>

          {/* Arm / Limb Gradient */}
          <radialGradient id={`armGrad-${agent}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor={cfg.bodyLight} />
            <stop offset="65%" stopColor={cfg.bodyBase} />
            <stop offset="100%" stopColor={cfg.bodyShadow} />
          </radialGradient>

          {/* Clay Soft Drop Shadow */}
          <filter id={`clayShadow-${agent}`} x="-20%" y="-10%" width="140%" height="130%">
            <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor={cfg.bodyShadow} floodOpacity="0.25" />
          </filter>
        </defs>

        {/* --- Antenna --- */}
        <g className="mascot-antenna">
          {/* Antenna Stalk */}
          <path
            d="M98 48 C98 32, 94 22, 92 16 C95 16, 99 22, 102 32 C104 38, 103 48, 102 48 Z"
            fill={cfg.bodyBase}
          />
          {/* Antenna Ball */}
          <circle
            cx="91"
            cy="15"
            r="12"
            fill={`url(#antennaGrad-${agent})`}
            filter={`url(#clayShadow-${agent})`}
          />
          {/* Antenna Specular Glint */}
          <circle cx="88" cy="12" r="3" fill="#FFFFFF" opacity="0.6" />
        </g>

        {/* --- Main Chubby Pill Body --- */}
        {/* Soft ground contact shadow */}
        <ellipse cx="100" cy="188" rx="55" ry="8" fill="#181212" opacity="0.08" />

        {/* Body Outline: smooth rounded head flowing down to 2 stubby legs */}
        <path
          d="
            M 48 100
            C 48 56, 70 38, 100 38
            C 130 38, 152 56, 152 100
            C 152 142, 152 168, 146 178
            C 140 186, 126 186, 118 174
            C 112 165, 108 156, 100 156
            C 92 156, 88 165, 82 174
            C 74 186, 60 186, 54 178
            C 48 168, 48 142, 48 100
            Z
          "
          fill={`url(#mascotBody-${agent})`}
          filter={`url(#clayShadow-${agent})`}
        />

        {/* Specular soft rim on upper head */}
        <path
          d="M 68 56 C 80 44, 112 44, 128 54"
          stroke="#FFFFFF"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.35"
        />

        {/* --- Faceplate: Smooth Milk Oval --- */}
        <path
          d="
            M 68 102
            C 68 74, 82 60, 100 60
            C 118 60, 132 74, 132 102
            C 132 126, 118 136, 100 136
            C 82 136, 68 126, 68 102
            Z
          "
          fill={`url(#faceGrad-${agent})`}
        />

        {/* --- Eyes & Facial Expressions --- */}
        {resolvedPose === 'wave' && (
          /* Cheerful Crescent Eyes (^_^) for Event Agent */
          <g>
            <path
              d="M 80 94 C 82 86, 92 86, 94 94"
              stroke="#221A1A"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M 106 94 C 108 86, 118 86, 120 94"
              stroke="#221A1A"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
            {/* Cute pink cheek blushes */}
            <ellipse cx="76" cy="104" rx="6" ry="3.5" fill="#F497A9" opacity="0.6" />
            <ellipse cx="124" cy="104" rx="6" ry="3.5" fill="#F497A9" opacity="0.6" />
          </g>
        )}

        {resolvedPose === 'sleep' && (
          /* Peaceful Resting Eyes (-_-) for Environment Agent */
          <g>
            <path
              d="M 80 98 C 84 104, 92 104, 96 98"
              stroke="#2A301E"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M 104 98 C 108 104, 116 104, 120 98"
              stroke="#2A301E"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
            {/* Subtle smiling mouth */}
            <path
              d="M 97 114 C 99 116, 101 116, 103 114"
              stroke="#2A301E"
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        )}

        {resolvedPose === 'curious' && (
          /* Wide Curious Eyes with catchlight glints for Student Agent */
          <g>
            {/* Left Eye */}
            <ellipse cx="86" cy="98" rx="8" ry="12" fill="#182332" />
            <circle cx="84" cy="94" r="3.5" fill="#FFFFFF" />
            <circle cx="89" cy="102" r="1.5" fill="#FFFFFF" />

            {/* Right Eye */}
            <ellipse cx="114" cy="98" rx="8" ry="12" fill="#182332" />
            <circle cx="112" cy="94" r="3.5" fill="#FFFFFF" />
            <circle cx="117" cy="102" r="1.5" fill="#FFFFFF" />

            {/* Curious little mouth dot */}
            <circle cx="100" cy="116" r="2.5" fill="#182332" />
          </g>
        )}

        {resolvedPose === 'alert' && (
          /* Big Glossy Eyes like reference image for Traffic Agent */
          <g>
            {/* Left Eye */}
            <ellipse cx="86" cy="98" rx="8.5" ry="12.5" fill="#1C1010" />
            <circle cx="84" cy="93" r="4" fill="#FFFFFF" />
            <circle cx="89" cy="102" r="1.8" fill="#FFFFFF" />

            {/* Right Eye */}
            <ellipse cx="114" cy="98" rx="8.5" ry="12.5" fill="#1C1010" />
            <circle cx="112" cy="93" r="4" fill="#FFFFFF" />
            <circle cx="117" cy="102" r="1.8" fill="#FFFFFF" />
          </g>
        )}

        {/* --- Cute Chubby Arms --- */}
        {resolvedPose === 'wave' ? (
          /* Waving right arm up (like top right of user reference image!) */
          <g>
            {/* Left arm resting on belly */}
            <ellipse
              cx="54"
              cy="126"
              rx="11"
              ry="16"
              transform="rotate(20 54 126)"
              fill={`url(#armGrad-${agent})`}
            />
            {/* Right arm waving up high! */}
            <path
              d="
                M 148 108
                C 158 98, 168 84, 166 76
                C 163 70, 154 74, 146 88
                C 142 96, 142 106, 144 112
                Z
              "
              fill={`url(#armGrad-${agent})`}
              filter={`url(#clayShadow-${agent})`}
            />
            {/* Cute wave sparks */}
            <path d="M 172 68 L 176 64" stroke={cfg.accentColor} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M 180 76 L 186 76" stroke={cfg.accentColor} strokeWidth="2.5" strokeLinecap="round" />
          </g>
        ) : (
          /* Default cute stubby arms resting on body */
          <g>
            {/* Left arm */}
            <ellipse
              cx="55"
              cy="128"
              rx="12"
              ry="17"
              transform="rotate(25 55 128)"
              fill={`url(#armGrad-${agent})`}
            />
            {/* Right arm */}
            <ellipse
              cx="145"
              cy="128"
              rx="12"
              ry="17"
              transform="rotate(-25 145 128)"
              fill={`url(#armGrad-${agent})`}
            />
          </g>
        )}
      </svg>
    </div>
  )
}

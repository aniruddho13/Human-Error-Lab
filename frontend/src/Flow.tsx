import { motion } from "framer-motion";
export default function Flow() {
  return (
    <svg
      className="flow"
      viewBox="0 0 630 530"
      role="img"
      aria-label="A double-click on Place order produces a duplicate order in DemoMart"
    >
      <defs>
        <linearGradient id="screen" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#253c68" />
          <stop offset=".5" stopColor="#15264a" />
          <stop offset="1" stopColor="#0d1d40" />
        </linearGradient>
        <linearGradient id="edge" x2="1" y2="0">
          <stop stopColor="#1d438e" />
          <stop offset=".46" stopColor="#18327b" />
          <stop offset=".5" stopColor="#5699ff" />
          <stop offset="1" stopColor="#133674" />
        </linearGradient>
        <linearGradient id="place">
          <stop stopColor="#1672fa" />
          <stop offset=".75" stopColor="#428cff" />
          <stop offset="1" stopColor="#6d9dff" />
        </linearGradient>
        <linearGradient id="arrow" x2=".65" y2="1">
          <stop stopColor="white" />
          <stop offset="1" stopColor="#8dcaff" />
        </linearGradient>
        <radialGradient id="aura">
          <stop stopColor="#1358ff" stopOpacity=".42" />
          <stop offset="1" stopColor="#0757ef" stopOpacity="0" />
        </radialGradient>
        <pattern id="net" width="36" height="36" patternUnits="userSpaceOnUse">
          <path
            d="M0 0H36V36H0Z"
            stroke="#3372f2"
            strokeWidth=".8"
            fill="none"
          />
        </pattern>
        <filter id="glow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
        <filter id="shadow" x="-35%" y="-50%" width="180%" height="230%">
          <feDropShadow
            dx="0"
            dy="12"
            stdDeviation="10"
            floodColor="#010822"
            floodOpacity=".8"
          />
        </filter>
      </defs>
      <ellipse cx="325" cy="297" rx="315" ry="225" fill="url(#aura)" />
      <g stroke="#204582" strokeWidth="1.2" fill="none">
        <path d="M8 284l116 64v44l143 79v31m-161-30 60-33M520 215l73-42v-48l31-17M47 191l92-55V95l95-52M459 464l83-51v-41l85-48M267 47l63 36 78-46M59 360l60 35" />
        {[
          [47, 191],
          [234, 43],
          [408, 37],
          [267, 502],
          [106, 472],
          [459, 464],
          [593, 160],
          [542, 372],
          [139, 95],
        ].map(([x, y]) => (
          <circle
            key={x}
            cx={x}
            cy={y}
            r="3.5"
            fill="#4686e8"
            stroke="#122b5a"
          />
        ))}
      </g>
      {[118, 65].map((y, i) => (
        <g key={y} transform={"matrix(.91 .48 -.91 .5 290 " + (57 + y) + ")"}>
          <rect
            width="292"
            height="256"
            y="8"
            rx="23"
            fill="#101f56"
            stroke="#245bd8"
            strokeWidth="2"
          />
          <rect
            width="292"
            height="256"
            rx="23"
            fill="#0d2360"
            stroke={i ? "#317afa" : "#1c55e6"}
            strokeWidth="2.5"
          />
          <rect width="292" height="256" rx="23" fill="url(#net)" />
          <rect
            width="292"
            height="256"
            rx="23"
            fill="none"
            stroke="#005bff"
            strokeWidth="8"
            filter="url(#glow)"
          />
          <path
            d="M20 256h82m100 0h65M292 25v43"
            stroke="#49c5ff"
            strokeWidth="2.5"
          />
        </g>
      ))}
      <g stroke="#448fff" strokeDasharray="4 5" opacity=".8">
        {[
          [66, 194],
          [546, 200],
          [324, 333],
          [289, 56],
        ].map(([x, y]) => (
          <path key={x} d={"M" + x + " " + y + "v119"} />
        ))}
      </g>
      <g transform="matrix(.91 .48 -.91 .5 290 55)">
        <rect
          width="292"
          height="256"
          y="11"
          rx="23"
          fill="url(#edge)"
          stroke="#3962af"
          strokeWidth="2"
        />
        <rect
          width="292"
          height="256"
          rx="23"
          fill="url(#screen)"
          stroke="#578dea"
          strokeWidth="2.4"
        />
        <path d="M0 41H292" stroke="#466194" />
        {["#72aeff", "#5589d6", "#406498"].map((c, i) => (
          <circle key={c} r="4.7" fill={c} cx={22 + i * 16} cy={21} />
        ))}
        <rect x="94" y="14" width="140" height="14" rx="7" fill="#0b1935" />
        <path
          stroke="#365383"
          strokeWidth="4"
          strokeLinecap="round"
          d="M116 21h83"
        />
        <rect
          x="23"
          y="60"
          width="85"
          height="77"
          rx="10"
          fill="#13284d"
          stroke="#406cb7"
        />
        <path d="M43 85l23-12 23 12-23 12z" fill="#83baff" />
        <path d="M43 85l23 12v25l-23-13" fill="#3779ea" />
        <path d="M89 85L66 97v25l23-13" fill="#204ec8" />
        <path
          d="M54 79l23 12v10"
          stroke="#c1e4ff"
          strokeWidth="4"
          fill="none"
        />
        <path
          d="M127 72H245"
          stroke="#a3c4fe"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M126 96h87m-87 19h48M28 159h74m123 0h37"
          stroke="#5275ad"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <rect
          x="22"
          y="183"
          width="248"
          height="53"
          rx="10"
          fill="#0066ff"
          filter="url(#glow)"
        />
        <rect
          x="22"
          y="183"
          width="248"
          height="53"
          rx="10"
          fill="url(#place)"
          stroke="#79cfff"
          strokeWidth="2"
        />
        <text
          x="146"
          y="216"
          fill="white"
          fontSize="20"
          fontWeight="650"
          textAnchor="middle"
        >
          Place order
        </text>
      </g>
      <g stroke="#71d8ff" strokeWidth="2.4" fill="none">
        {[0, 0.48].map((n) => (
          <motion.ellipse
            key={n}
            cx="286"
            cy="258"
            rx="35"
            ry="20"
            animate={{ scale: [0.7, 1.8], opacity: [1, 0] }}
            transition={{
              duration: 1.7,
              repeat: Infinity,
              repeatDelay: 1,
              delay: n,
            }}
          />
        ))}
      </g>
      <g filter="url(#shadow)">
        <motion.g
          animate={{ x: [0, 0, -5, 0, -5, 0, 0], y: [0, 0, -6, 0, -6, 0, 0] }}
          transition={{ duration: 2.7, repeat: Infinity }}
        >
          <path
            d="M289 258l72 31-29 9 21 36-18 9-21-36-19 23z"
            fill="#1364dc"
            stroke="#081c46"
            strokeWidth="7"
            strokeLinejoin="round"
          />
          <path
            d="M288 252l72 31-29 9 21 36-18 9-21-36-19 23z"
            fill="url(#arrow)"
            stroke="white"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </motion.g>
      </g>
      <g fontFamily="JetBrains Mono, monospace" fontSize="15">
        <path
          d="M174 131v77l78 43"
          fill="none"
          stroke="#4bdcfa"
          strokeDasharray="4 4"
        />
        <circle cx="252" cy="251" r="4" fill="#5eecff" />
        <g transform="translate(31 90)" filter="url(#shadow)">
          <rect
            width="175"
            height="49"
            rx="11"
            fill="#0d2035"
            stroke="#287791"
          />
          <path
            stroke="#46e7ff"
            fill="none"
            strokeWidth="2"
            d="M22 20l6 17 3-7 7-3zM22 12v4m-9 4h4m-2-7 3 3m13-3-3 3m-13 12 3-3"
          />
          <text fill="#7aebff" x="51" y="30">
            Double-click
          </text>
        </g>
        <path
          d="M468 323v-51l-24-15"
          stroke="#fa6688"
          strokeDasharray="4 4"
          fill="none"
        />
        <circle cx="444" cy="257" r="4" fill="#ff7185" />
        <g transform="translate(394 320)" filter="url(#shadow)">
          <rect
            width="204"
            height="50"
            rx="11"
            fill="#24192b"
            stroke="#944361"
          />
          <path
            d="M25 13l12 22H13zM25 21v6m0 2v2"
            fill="none"
            stroke="#ff6884"
            strokeLinejoin="round"
            strokeWidth="2"
          />
          <text x="49" y="31" fill="#ff95a5">
            Duplicate order
          </text>
        </g>
      </g>
    </svg>
  );
}

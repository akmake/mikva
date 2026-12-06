// איקון "מקוואות חב״ד" (טיפה ובית, בלי הכיתוב), מצויר לפי הלוגו.
// הסמל שייך לבעליו ומשמש כאן רק לזיהוי הגוף המפקח.
export default function ChabadLogo({ size = 22, title }) {
  return (
    <svg width={size * 0.72} height={size} viewBox="578 0 200 272" aria-hidden={title ? undefined : true} role={title ? 'img' : undefined} aria-label={title}>
      <defs>
        <clipPath id="cb-drop">
          <path d="M678 0C714 50 776 105 776 174c0 55-44 98-98 98s-98-43-98-98C580 105 642 50 678 0Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#cb-drop)">
        <rect x="578" width="200" height="274" fill="#2488cc" />
        <path d="M578 0H778V66Q678 100 578 66Z" fill="#29a9e0" />
        <path d="M578 180Q640 170 678 215Q640 262 600 274H578Z" fill="#1a5ca8" />
        <path d="M778 180Q716 170 678 215Q716 262 756 274H778Z" fill="#1a5ca8" />
        <path d="M678 190C712 214 712 252 678 274C644 252 644 214 678 190Z" fill="#29a9e0" />
        <path d="M606 172 678 100 750 172v34Q678 160 606 206Z" fill="#1270b8" />
      </g>
      {/* הגג הלבן והחלון */}
      <path d="M591 176 678 91 765 176" fill="none" stroke="#fff" strokeWidth="15" />
      <path d="M655 152a21 21 0 0 1 20-21v21ZM681 131a21 21 0 0 1 20 21h-20ZM655 158h20v20h-20ZM681 158h20v20h-20Z" fill="#fff" />
    </svg>
  )
}

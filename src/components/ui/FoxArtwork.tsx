import fox from '../../assets/fox.jpeg'

// Coordinates follow the planes of the original 1199 x 1312 sculpture.
export function FoxArtwork() {
  return (
    <div className="fox" aria-hidden="true">
      <img
        className="hero-image"
        src={fox}
        width={1199}
        height={1312}
        alt=""
        fetchPriority="high"
      />
      <div className="fox-light">
        <svg viewBox="0 0 1199 1312" fill="#daeaff" focusable="false">
          <g className="facet-left">
            <path d="M530 28 613 148 626 211Z M555 250 608 215 626 276Z M626 211 681 186 654 265Z M515 311 555 250 551 293Z" />
            <path d="M581 362 604 441 567 483Z M567 483 620 545 615 456Z M545 588 581 572 568 489Z M595 684 619 689 657 951Z" />
            <path d="M352 762 361 691 446 660Z M295 795 329 841 284 883Z M329 841 410 853 352 762Z M415 905 491 901 473 959Z M310 1013 388 1044 379 991Z" />
          </g>
          <g className="facet-right">
            <path d="M831 28 748 148 736 211Z M807 250 753 215 736 276Z M736 211 681 186 708 265Z M847 311 807 250 811 293Z" />
            <path d="M780 362 758 441 798 483Z M798 483 745 545 751 456Z M819 588 786 572 798 489Z M770 684 753 689 717 951Z" />
            <path d="M351 762 447 660 406 750Z M387 818 452 846 491 901Z M415 905 473 959 374 917Z M811 782 838 746 833 829Z M833 829 873 836 823 902Z" />
          </g>
          <path
            opacity=".24"
            d="M681 186 626 211 681 243 736 211Z M687 602 620 545 631 477Z M687 602 745 545 734 477Z M284 883 329 841 375 917Z"
          />
          <path
            fill="none"
            stroke="white"
            strokeWidth="3"
            d="M555 250 626 276 654 265 M807 250 736 276 708 265 M567 483 687 602 798 483 M295 795 352 762 446 660 M329 841 410 853 491 901"
          />
        </svg>
      </div>
    </div>
  )
}

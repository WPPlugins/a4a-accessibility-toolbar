/*!
 * a4a Accessibility Toolbar – core widget
 * a4a מבית WebDHM – https://www.a4a.co.il
 *
 * One file, no dependencies, no external requests. Works on any site:
 *
 *   <script>window.a4aToolbarConfig = { statementUrl: '/accessibility-statement/' };</script>
 *   <script src="a4a-toolbar.js" defer></script>
 *
 * Config (all optional):
 *   statementUrl  link to the site's accessibility statement
 *   credit        show the "a4a accessibility toolbar" credit line (default off)
 *   position      'bottom-start' (default) | 'bottom-end' | 'top-start' | 'top-end'
 *                 start / end follow the page direction (start = right on a Hebrew page);
 *                 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right' stay on that side on
 *                 every page - for sites whose other floating buttons sit on one side in any language
 *   offset        distance from the screen edges in px (default 16)
 *   tabOrder      'start' (default: first Tab stop after the page's skip link) | 'end'
 *   lang          'he' | 'en' – default: from <html lang>
 *   accessKey     letter or digit for the Alt+key shortcut that opens and closes the toolbar
 *                 (default 'a'; '' turns it off). Matched by physical key, so it works in any
 *                 keyboard layout (Alt+A is also Alt+ש on a Hebrew keyboard)
 *
 * The toolbar is an extra for visitors. It does not make a site accessible – the site itself
 * has to be. It is itself built to WCAG 2.2 AA: a named modal dialog that keeps Tab inside
 * it, closes with its close button, Escape, Alt+key or a click outside, returns focus to where it
 * was opened from, and the button never hides the element in focus.
 *
 * The UI lives in a Shadow DOM, so the site's CSS can't change it. The visitor's choices are
 * applied to the page with classes on <html> and one <style> element, and kept in the
 * visitor's browser only (localStorage) – no cookies, no tracking.
 */
( function () {
	'use strict';

	if ( window.a4aToolbar || ! document.documentElement.attachShadow ) {
		return;
	}

	var config = Object.assign( {
		statementUrl: '',
		position: 'bottom-start',
		offset: 16,
		tabOrder: 'start',
		lang: '',
		accessKey: 'a',
		credit: false,
	}, window.a4aToolbarConfig || {} );

	var STORAGE_KEY = 'a4a-toolbar';
	// up to 200% - WCAG 1.4.4 Resize Text
	var FONT_STEPS = [ 1, 1.25, 1.5, 1.75, 2 ];

	var STRINGS = {
		he: {
			button: 'תפריט נגישות',
			label: 'נגישות',
			title: 'התאמות נגישות',
			close: 'סגירה',
			fontSize: 'גודל טקסט',
			smaller: 'הקטנה',
			larger: 'הגדלה',
			fontStatus: 'גודל טקסט: %s',
			lineSpacing: 'ריווח שורות',
			letterSpacing: 'ריווח אותיות',
			contrast: 'ניגודיות גבוהה',
			links: 'קו תחתון לקישורים',
			focus: 'סימון מיקוד בולט',
			motion: 'עצירת אנימציות',
			readableFont: 'גופן קריא',
			invert: 'ניגודיות הפוכה',
			grayscale: 'גווני אפור',
			hideImages: 'הסתרת תמונות',
			headings: 'הדגשת כותרות',
			cursorDark: 'סמן גדול כהה',
			cursorLight: 'סמן גדול בהיר',
			guide: 'מדריך קריאה',
			groupText: 'טקסט',
			groupDisplay: 'צבעים ותצוגה',
			groupNav: 'ניווט וקריאה',
			closed: 'תפריט הנגישות נסגר',
			reset: 'איפוס הגדרות',
			resetDone: 'ההגדרות אופסו',
			statement: 'הצהרת הנגישות של האתר',
			credit: 'סרגל הנגישות של a4a',
			shortcut: 'פתיחה וסגירה מכל מקום בדף:',
		},
		en: {
			button: 'Accessibility menu',
			label: 'Accessibility',
			title: 'Accessibility settings',
			close: 'Close',
			fontSize: 'Text size',
			smaller: 'Smaller',
			larger: 'Larger',
			fontStatus: 'Text size: %s',
			lineSpacing: 'Line spacing',
			letterSpacing: 'Letter spacing',
			contrast: 'High contrast',
			links: 'Underline links',
			focus: 'Strong focus outline',
			motion: 'Stop animations',
			readableFont: 'Readable font',
			invert: 'Inverted colours',
			grayscale: 'Grayscale',
			hideImages: 'Hide images',
			headings: 'Highlight headings',
			cursorDark: 'Big dark cursor',
			cursorLight: 'Big light cursor',
			guide: 'Reading guide',
			groupText: 'Text',
			groupDisplay: 'Colours and display',
			groupNav: 'Navigation and reading',
			closed: 'Accessibility menu closed',
			reset: 'Reset settings',
			resetDone: 'Settings were reset',
			statement: 'This site\'s accessibility statement',
			credit: 'a4a accessibility toolbar',
			shortcut: 'Open and close from anywhere on the page:',
		},
	};

	// On/off features: state key -> class on <html>, group in the dialog, and a feature that
	// can't be on at the same time (turning one on turns the other off)
	var GROUPS = [ 'groupText', 'groupDisplay', 'groupNav' ];
	var TOGGLES = [
		{ key: 'lineSpacing', cls: 'a4a-tb-line-spacing', icon: 'lines', group: 'groupText' },
		{ key: 'letterSpacing', cls: 'a4a-tb-letter-spacing', icon: 'letters', group: 'groupText' },
		{ key: 'readableFont', cls: 'a4a-tb-readable', icon: 'font', group: 'groupText' },
		{ key: 'contrast', cls: 'a4a-tb-contrast', icon: 'contrast', group: 'groupDisplay' },
		{ key: 'invert', cls: 'a4a-tb-invert', icon: 'invert', group: 'groupDisplay' },
		{ key: 'grayscale', cls: 'a4a-tb-grayscale', icon: 'drop', group: 'groupDisplay' },
		{ key: 'hideImages', cls: 'a4a-tb-hide-images', icon: 'noImage', group: 'groupDisplay' },
		{ key: 'links', cls: 'a4a-tb-links', icon: 'link', group: 'groupNav' },
		{ key: 'headings', cls: 'a4a-tb-headings', icon: 'heading', group: 'groupNav' },
		{ key: 'focus', cls: 'a4a-tb-focus', icon: 'focus', group: 'groupNav' },
		{ key: 'cursorDark', cls: 'a4a-tb-cursor-dark', icon: 'cursorDark', group: 'groupNav', excludes: 'cursorLight' },
		{ key: 'cursorLight', cls: 'a4a-tb-cursor-light', icon: 'cursorLight', group: 'groupNav', excludes: 'cursorDark' },
		{ key: 'guide', cls: 'a4a-tb-guide', icon: 'guide', group: 'groupNav' },
		{ key: 'motion', cls: 'a4a-tb-no-motion', icon: 'pause', group: 'groupNav' },
	];

	var accessKey = /^[a-z0-9]$/i.test( config.accessKey ) ? config.accessKey.toUpperCase() : '';
	var shortcut = accessKey ? 'Alt+' + accessKey : '';

	var pageLang = ( config.lang || document.documentElement.lang || 'he' ).toLowerCase();
	var lang = 0 === pageLang.indexOf( 'he' ) ? 'he' : 'en';
	var t = STRINGS[ lang ];
	var dir = 'he' === lang ? 'rtl' : 'ltr';

	/* ------------------------------------------------------------ state */

	function defaults() {
		var state = { font: 0, seen: false };
		TOGGLES.forEach( function ( f ) {
			state[ f.key ] = false;
		} );
		return state;
	}

	function load() {
		var state = defaults();
		try {
			var saved = JSON.parse( window.localStorage.getItem( STORAGE_KEY ) || '{}' );
			Object.keys( state ).forEach( function ( k ) {
				if ( typeof saved[ k ] === typeof state[ k ] ) {
					state[ k ] = saved[ k ];
				}
			} );
		} catch ( e ) {}
		state.font = Math.max( 0, Math.min( FONT_STEPS.length - 1, state.font | 0 ) );
		return state;
	}

	function save() {
		try {
			window.localStorage.setItem( STORAGE_KEY, JSON.stringify( state ) );
		} catch ( e ) {}
	}

	var state = load();

	/* ----------------------------------------------- effects on the page */

	var HOST_ID = 'a4a-toolbar';
	var NOT_HOST = ':not(#' + HOST_ID + ')';

	var PAGE_CSS = [
		// Line spacing and paragraph spacing (WCAG 1.4.12 values)
		'html.a4a-tb-line-spacing body ' + NOT_HOST + ' { line-height: 1.8 !important; }',
		'html.a4a-tb-line-spacing body p { margin-bottom: 1.5em !important; }',
		// Letter and word spacing (WCAG 1.4.12 values)
		'html.a4a-tb-letter-spacing body ' + NOT_HOST + ' { letter-spacing: .12em !important; word-spacing: .16em !important; }',
		// High contrast: white on black, yellow links (17:1 and 19:1)
		'html.a4a-tb-contrast, html.a4a-tb-contrast body { background: #000 !important; }',
		'html.a4a-tb-contrast body ' + NOT_HOST + ':not(img):not(video):not(picture):not(svg):not(svg *) { background-color: #000 !important; background-image: none !important; color: #fff !important; border-color: #fff !important; text-shadow: none !important; box-shadow: none !important; }',
		// two id :not()s outweigh the one in the rule above
		'html.a4a-tb-contrast body a' + NOT_HOST + ':not(#a4a-tb-x), html.a4a-tb-contrast body a *' + NOT_HOST + ':not(#a4a-tb-x) { color: #ffeb3b !important; }',
		'html.a4a-tb-contrast body button, html.a4a-tb-contrast body input, html.a4a-tb-contrast body select, html.a4a-tb-contrast body textarea, html.a4a-tb-contrast body .elementor-button { border: 2px solid #fff !important; }',
		'html.a4a-tb-contrast body svg:not(#' + HOST_ID + ' svg) { fill: currentColor; }',
		'html.a4a-tb-contrast body ::placeholder { color: #ccc !important; }',
		// Underlined links
		'html.a4a-tb-links body a[href] { text-decoration: underline !important; text-decoration-thickness: 2px !important; text-underline-offset: 3px !important; }',
		// Strong focus: yellow inner ring, black outer ring – visible on any background
		'html.a4a-tb-focus body ' + NOT_HOST + ':focus-visible { outline: 3px solid #111 !important; outline-offset: 3px !important; box-shadow: 0 0 0 3px #ffd400 !important; }',
		// Stop animations: finish them at once instead of removing them, so elements that
		// animate in (e.g. Elementor entrance animations) still end up visible
		'html.a4a-tb-no-motion *, html.a4a-tb-no-motion *::before, html.a4a-tb-no-motion *::after { animation-duration: 0s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; transition-duration: 0s !important; transition-delay: 0s !important; scroll-behavior: auto !important; }',
		// Readable font - icon fonts keep theirs (Font Awesome, eicons, dashicons, hidden icon elements)
		'html.a4a-tb-readable body ' + NOT_HOST + ':not(i):not([class^="fa"]):not([class*=" fa"]):not([class*="eicon"]):not([class*="dashicons"]):not(.material-icons):not([aria-hidden="true"]) { font-family: Arial, "Helvetica Neue", Helvetica, sans-serif !important; }',
		// Inverted colours and grayscale filter the root: a filter on the root element doesn't
		// change how position: fixed works (on any other element it would). Media is inverted back.
		'html.a4a-tb-invert { filter: invert(1) hue-rotate(180deg); background: #fff; }',
		'html.a4a-tb-grayscale { filter: grayscale(1); }',
		'html.a4a-tb-invert.a4a-tb-grayscale { filter: invert(1) hue-rotate(180deg) grayscale(1); }',
		'html.a4a-tb-invert body img:not(picture img), html.a4a-tb-invert body picture, html.a4a-tb-invert body video, html.a4a-tb-invert body iframe, html.a4a-tb-invert body canvas { filter: invert(1) hue-rotate(180deg); }',
		// Hide images: their alt text is shown in their place (span.a4a-tb-alt, added by script)
		'html.a4a-tb-hide-images body img, html.a4a-tb-hide-images body picture, html.a4a-tb-hide-images body video, html.a4a-tb-hide-images body canvas { display: none !important; }',
		'html.a4a-tb-hide-images body ' + NOT_HOST + ' { background-image: none !important; }',
		'.a4a-tb-alt { display: none; }',
		'html.a4a-tb-hide-images .a4a-tb-alt { display: inline-block !important; max-width: 100%; padding: 2px 6px; border: 1px dashed currentColor; font-size: 15px; line-height: 1.35 !important; white-space: normal; }',
		// Highlight headings: a ring in the heading's own colour, so it contrasts like the text
		'html.a4a-tb-headings body :is(h1, h2, h3, h4, h5, h6, [role="heading"]) { outline: 3px dashed currentColor !important; outline-offset: 4px !important; }',
		// Text size fallback for sites with px font sizes: each element's own size, set by script as a variable.
		// Weaker than the line spacing rule above, which wins while it is on.
		'html.a4a-tb-scaled [style*="--a4a-tb-fs"] { font-size: var(--a4a-tb-fs) !important; }',
		'html.a4a-tb-scaled [style*="--a4a-tb-lh"] { line-height: var(--a4a-tb-lh) !important; }',
	].join( '\n' );

	// Big cursors: 48px arrow and hand, dark with a white edge or light with a dark edge
	function cursorCss( cls, fill, edge ) {
		var svg = function ( path, w ) {
			return 'url("data:image/svg+xml,' + encodeURIComponent( '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24"><path d="' + path + '" fill="' + fill + '" stroke="' + edge + '" stroke-width="' + w + '" stroke-linejoin="round"/></svg>' ) + '")';
		};
		var arrow = svg( 'M3 1.5v19l5-4.6 3.2 7 3.3-1.5-3.2-6.9H18z', 1.4 );
		var hand = svg( 'M9.5 2.8a1.6 1.6 0 013.2 0v7l.6-.1a1.6 1.6 0 013 .7v.4a1.6 1.6 0 013 .7v.7a1.6 1.6 0 013 .8v4.6c0 3.2-2.3 5.6-5.4 5.6h-2.6c-1.8 0-3.3-.9-4.3-2.4L5.4 15a1.6 1.6 0 012.6-1.9l1.5 1.8z', 1.2 );
		return 'html.' + cls + ', html.' + cls + ' * { cursor: ' + arrow + ' 6 3, auto !important; }\n'
			+ 'html.' + cls + ' :is(a[href], button, [role="button"], label, select, summary, input[type="checkbox"], input[type="radio"]), html.' + cls + ' :is(a[href], button, [role="button"]) * { cursor: ' + hand + ' 20 3, pointer !important; }';
	}

	function injectPageCss() {
		var style = document.createElement( 'style' );
		style.id = 'a4a-toolbar-page-css';
		style.textContent = PAGE_CSS + '\n' + cursorCss( 'a4a-tb-cursor-dark', '#000', '#fff' ) + '\n' + cursorCss( 'a4a-tb-cursor-light', '#fff', '#000' );
		document.head.appendChild( style );
	}

	// A sample of the page's own text, to see whether scaling the root font size reaches it
	function textSample() {
		return document.querySelector( 'main p, [role="main"] p, article p, p, li' );
	}

	/*
	 * Text size: scale the root font size first, which is what rem / em based sites expect.
	 * Sites with font sizes in px (Elementor's default) don't follow it - then every element's own
	 * font size, and a px line height with it, is scaled from its size at 100%. Widths and positions
	 * stay as they are: zooming the page instead broke parts that scripts place by measuring the page
	 * (Elementor's mobile menu ended up twice as wide as the screen).
	 */
	var scaledEls = [];
	var originals = new WeakMap();
	var scaleObserver = null;

	function applyFont() {
		var root = document.documentElement;
		var factor = FONT_STEPS[ state.font ];
		root.style.removeProperty( 'font-size' );
		unscaleText();
		if ( 1 === factor ) {
			return;
		}
		var sample = textSample();
		var before = sample ? parseFloat( getComputedStyle( sample ).fontSize ) : 0;
		root.style.setProperty( 'font-size', ( factor * 100 ) + '%', 'important' );
		var after = sample ? parseFloat( getComputedStyle( sample ).fontSize ) : 0;
		if ( ! sample || after < before * ( 1 + ( factor - 1 ) / 2 ) ) {
			root.style.removeProperty( 'font-size' );
			scaleText( factor );
		}
	}

	function scalable( el ) {
		return el instanceof HTMLElement && el.id !== HOST_ID && ! /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|BR)$/.test( el.tagName )
			&& ! ( host && host.contains( el ) );
	}

	// Sizes at 100%, all read before any is written, so no element is measured already scaled
	function measure( el ) {
		var cs = getComputedStyle( el );
		return { fs: parseFloat( cs.fontSize ), lh: /px$/.test( cs.lineHeight ) ? parseFloat( cs.lineHeight ) : 0 };
	}

	function setScaled( el, size, factor ) {
		originals.set( el, size );
		if ( size.fs ) {
			el.style.setProperty( '--a4a-tb-fs', ( size.fs * factor ) + 'px' );
		}
		if ( size.lh ) {
			el.style.setProperty( '--a4a-tb-lh', ( size.lh * factor ) + 'px' );
		}
		scaledEls.push( el );
	}

	function scaleText( factor ) {
		var els = Array.prototype.filter.call( document.body.querySelectorAll( '*' ), scalable );
		var sizes = els.map( measure );
		els.forEach( function ( el, i ) {
			setScaled( el, sizes[ i ], factor );
		} );
		document.documentElement.classList.add( 'a4a-tb-scaled' );

		// Content added later (popups, form hints and errors, the alt texts of hidden images): measured with
		// the scaling switched off for a moment - sizes in em would otherwise grow twice. Nothing is drawn
		// in between, so the page doesn't flicker.
		if ( window.MutationObserver ) {
			scaleObserver = new MutationObserver( function ( records ) {
				var added = [];
				records.forEach( function ( r ) {
					Array.prototype.filter.call( r.addedNodes, scalable ).forEach( function ( node ) {
						[ node ].concat( Array.prototype.filter.call( node.querySelectorAll( '*' ), scalable ) ).forEach( function ( el ) {
							if ( ! originals.has( el ) && added.indexOf( el ) < 0 ) {
								added.push( el );
							}
						} );
					} );
				} );
				if ( ! added.length ) {
					return;
				}
				var rootEl = document.documentElement;
				rootEl.classList.remove( 'a4a-tb-scaled' );
				var sizes = added.map( measure );
				rootEl.classList.add( 'a4a-tb-scaled' );
				added.forEach( function ( el, i ) {
					setScaled( el, sizes[ i ], factor );
				} );
			} );
			scaleObserver.observe( document.body, { childList: true, subtree: true } );
		}
	}

	function unscaleText() {
		if ( scaleObserver ) {
			scaleObserver.disconnect();
			scaleObserver = null;
		}
		document.documentElement.classList.remove( 'a4a-tb-scaled' );
		scaledEls.forEach( function ( el ) {
			el.style.removeProperty( '--a4a-tb-fs' );
			el.style.removeProperty( '--a4a-tb-lh' );
			if ( '' === el.getAttribute( 'style' ) ) {
				el.removeAttribute( 'style' );
			}
			originals.delete( el );
		} );
		scaledEls = [];
	}

	function stopMotion() {
		document.querySelectorAll( 'video[autoplay]' ).forEach( function ( v ) {
			try {
				v.pause();
			} catch ( e ) {}
		} );
		document.querySelectorAll( '.swiper, .swiper-container' ).forEach( function ( el ) {
			if ( el.swiper && el.swiper.autoplay && el.swiper.autoplay.running ) {
				el.swiper.autoplay.stop();
			}
		} );
	}

	// Hidden images: put the alt text in their place (images with an empty alt are decorative)
	function altTexts( show ) {
		document.querySelectorAll( '.a4a-tb-alt' ).forEach( function ( s ) {
			s.remove();
		} );
		if ( ! show ) {
			return;
		}
		document.querySelectorAll( 'body img[alt]' ).forEach( function ( img ) {
			var alt = img.getAttribute( 'alt' ).trim();
			if ( alt ) {
				var span = document.createElement( 'span' );
				span.className = 'a4a-tb-alt';
				span.textContent = alt;
				var at = img.parentElement && 'PICTURE' === img.parentElement.tagName ? img.parentElement : img;
				at.insertAdjacentElement( 'afterend', span );
			}
		} );
	}

	function applyAll() {
		var root = document.documentElement;
		TOGGLES.forEach( function ( f ) {
			root.classList.toggle( f.cls, !! state[ f.key ] );
		} );
		applyFont();
		altTexts( state.hideImages );
		if ( state.motion ) {
			stopMotion();
		}
		if ( wrap ) {
			// The page's inverted colours would invert the toolbar too - invert it back
			wrap.classList.toggle( 'reinvert', !! state.invert );
			guide.classList.toggle( 'reinvert', !! state.invert );
			guide.hidden = ! state.guide;
		}
	}

	/*
	 * Reading guide: a bar under the line being read. It follows the mouse or finger, and
	 * goes under the element in keyboard focus.
	 */
	function moveGuide( y ) {
		if ( state.guide ) {
			guide.style.top = Math.round( y ) + 'px';
		}
	}

	/* -------------------------------------------------------------- UI */

	var ICONS = {
		// the 4-figure from the a4a logo (wheelchair user)
		logo: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><g transform="translate(24.7 45.9)"><path fill="#fff" d="M21.38-10.81L21.38-5.83L18.49-5.83L18.49 0L12.31 0L12.31-5.83L1.41-5.83L1.06-9.79L12.30-27.67L18.49-27.67L18.49-10.81L21.38-10.81ZM7.05-10.81L12.31-10.81L12.31-19.27L11.97-18.68L7.05-10.81Z"/><circle cx="20.2" cy="-32.5" r="3.4" fill="#9CC9F5"/><path d="M11.0 2.1 A10.1 10.1 0 1 1 -1.6 -12.9" fill="none" stroke="#9CC9F5" stroke-width="3.3" stroke-linecap="round"/></g></svg>',
		close: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
		minus: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
		plus: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14M12 5v14" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
		check: '<svg class="check" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
		lines: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 6h11M9 12h11M9 18h11M4 4v16M2.5 6.5L4 4l1.5 2.5M2.5 17.5L4 20l1.5-2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
		letters: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 15l3.5-9L10 15M4.3 12h4.4M14 6v9M14 6h3a2.2 2.2 0 010 4.5h-3h3.5a2.25 2.25 0 010 4.5H14M3 19.5h18M5.5 18l-2.5 1.5 2.5 1.5M18.5 18l2.5 1.5-2.5 1.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
		contrast: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.5a8.5 8.5 0 010 17z" fill="currentColor"/></svg>',
		link: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1M4 22h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
		focus: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6.5" y="8" width="11" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="2.5" y="4" width="19" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2.5"/></svg>',
		pause: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 8.5v7M14 8.5v7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
		font: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2.5 18L7 5.5 11.5 18M4.2 13.5h5.6M19.5 10.5v7.5M19.5 13.2a3 3 0 10-.1 2.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
		invert: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 21L21 3v15a3 3 0 01-3 3z" fill="currentColor"/></svg>',
		drop: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.8s6.5 7.2 6.5 11.7a6.5 6.5 0 01-13 0C5.5 10 12 2.8 12 2.8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M6.3 15h11.4M7.5 18h9" stroke="currentColor" stroke-width="2"/></svg>',
		noImage: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="4.5" width="18" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 16l4-4.5 3 3 2-2 3 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M3 21L21 3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
		heading: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 6v12M16 6v12M8 12h8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><rect x="2" y="2.5" width="20" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 2.4"/></svg>',
		cursorDark: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 2v17.5l4.6-4.2 2.9 6.4 3-1.4-2.9-6.3h6z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
		cursorLight: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 2v17.5l4.6-4.2 2.9 6.4 3-1.4-2.9-6.3h6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
		guide: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 5h16M4 19h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="2" y="9.5" width="20" height="5" rx="1.5" fill="currentColor"/></svg>',
		reset: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12a8 8 0 108-8 8.2 8.2 0 00-5.7 2.3L4 8.5M4 4v4.5h4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
	};

	var UI_CSS = [
		':host { all: initial; }',
		'*, *::before, *::after { box-sizing: border-box; }',
		'.wrap { position: fixed; z-index: 2147483000; font-family: system-ui, -apple-system, "Segoe UI", Arial, sans-serif; font-size: 16px; line-height: 1.4; color: #1B2430; letter-spacing: normal; word-spacing: normal; }',
		'.wrap.bottom { bottom: var(--off); } .wrap.top { top: var(--off); }',
		'.wrap.start { inset-inline-start: var(--off); } .wrap.end { inset-inline-end: var(--off); }',
		'.wrap.left { left: var(--off); } .wrap.right { right: var(--off); }',
		// Button: the logo tile, white ring (3:1 on dark sites) + shadow (on light sites)
		'.btn { display: flex; align-items: center; gap: 8px; min-width: 52px; height: 52px; padding: 0; border: 2px solid #fff; border-radius: 14px; background: #0B4F8A; color: #fff; cursor: pointer; box-shadow: 0 0 0 1px rgba(15,30,51,.55), 0 3px 10px rgba(0,0,0,.3); font: inherit; font-weight: 700; }',
		'.btn svg { width: 48px; height: 48px; flex: none; }',
		'.btn .label { display: none; padding-inline-end: 14px; font-size: 16px; white-space: nowrap; }',
		'.btn.show-label .label, .btn:hover .label, .btn:focus-visible .label { display: inline; }',
		'.btn:hover { background: #083A66; }',
		'button:focus-visible, a:focus-visible, [tabindex]:focus-visible { outline: 3px solid #111; outline-offset: 2px; box-shadow: 0 0 0 2px #fff; }',
		'.btn:focus-visible { outline-offset: 3px; box-shadow: 0 0 0 1px rgba(15,30,51,.55), 0 0 0 3px #ffd400; }',
		// Dialog
		'.dlg { position: absolute; width: min(420px, calc(100vw - 2 * var(--off))); max-height: calc(100vh - 52px - 3 * var(--off)); overflow: auto; overscroll-behavior: contain; scroll-padding-top: 80px; scroll-padding-bottom: 12px; background: #fff; border: 2px solid #0B4F8A; border-radius: 14px; box-shadow: 0 8px 28px rgba(0,0,0,.28); padding: 0 0 12px; }',
		'.dlg[hidden] { display: none; }',
		'.dlg:focus { outline: none; }',
		'.bottom .dlg { bottom: calc(100% + 10px); } .top .dlg { top: calc(100% + 10px); }',
		'.start .dlg { inset-inline-start: 0; } .end .dlg { inset-inline-end: 0; } .left .dlg { left: 0; } .right .dlg { right: 0; }',
		'.head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 12px 10px 16px; background: #0B4F8A; color: #fff; border-radius: 11px 11px 0 0; position: sticky; top: 0; z-index: 2; }',
		'[dir="rtl"] .head { padding: 10px 16px 10px 12px; }',
		'h2 { margin: 0; font-size: 19px; font-weight: 700; }',
		'.close { display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border: 2px solid #fff; border-radius: 10px; background: transparent; color: #fff; cursor: pointer; }',
		'.close svg { width: 22px; height: 22px; }',
		'.close:hover { background: #083A66; }',
		'.head .close:focus-visible { outline-color: #ffd400; box-shadow: none; }',
		'.body { padding: 14px 14px 4px; display: grid; gap: 14px; }',
		// Text size row
		'.size { border: 1px solid #7A8699; border-radius: 10px; padding: 10px; margin: 0; }',
		'.size legend { padding: 0 4px; font-weight: 700; }',
		'.size .row { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 8px; }',
		'.size output { min-width: 56px; text-align: center; font-weight: 700; font-size: 17px; }',
		'.step { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 44px; padding: 6px 10px; border: 2px solid #0B4F8A; border-radius: 10px; background: #fff; color: #0B4F8A; font: inherit; font-weight: 700; cursor: pointer; }',
		'.step svg { width: 18px; height: 18px; }',
		'.step:hover { background: #F2F5F9; }',
		'.step[aria-disabled="true"] { border-color: #7A8699; color: #4A5566; cursor: not-allowed; background: #fff; }',
		// Toggles: pressed state shown by fill AND a check mark, not by colour alone
		'.group { display: grid; gap: 8px; }',
		'h3 { margin: 0; font-size: 16px; font-weight: 700; color: #0F1E33; }',
		'.toggles { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }',
		'.tgl { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; width: 100%; height: 100%; min-height: 84px; padding: 10px 4px; border: 2px solid #7A8699; border-radius: 10px; background: #fff; color: #1B2430; font: inherit; font-size: 15px; font-weight: 600; text-align: center; cursor: pointer; }',
		'.tgl > svg:not(.check) { width: 28px; height: 28px; color: #0B4F8A; }',
		'.tgl:hover { border-color: #0B4F8A; background: #F2F5F9; }',
		'.tgl[aria-pressed="true"] { border-color: #0B4F8A; background: #0B4F8A; color: #fff; }',
		'.tgl[aria-pressed="true"] > svg:not(.check) { color: #fff; }',
		'.tgl .check { display: none; position: absolute; top: 6px; inset-inline-end: 6px; width: 20px; height: 20px; padding: 2px; border-radius: 50%; background: #fff; color: #0B4F8A; }',
		'.tgl[aria-pressed="true"] .check { display: block; }',
		'.reset { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; min-height: 44px; border: 2px solid #0B4F8A; border-radius: 10px; background: #fff; color: #0B4F8A; font: inherit; font-weight: 700; cursor: pointer; }',
		'.reset svg { width: 20px; height: 20px; }',
		'.reset:hover { background: #F2F5F9; }',
		'.links { margin: 0; padding: 0 16px; display: grid; gap: 6px; font-size: 15px; }',
		'.links a { color: #0B4F8A; text-decoration: underline; text-underline-offset: 3px; display: inline-block; padding: 4px 0; }',
		'.links a:hover { color: #083A66; }',
		'.credit { color: #4A5566; font-size: 13px; }',
		'.hint { margin: 0; color: #4A5566; font-size: 14px; }',
		'kbd { display: inline-block; padding: 0 6px; border: 1px solid #7A8699; border-radius: 4px; background: #F2F5F9; color: #1B2430; font: inherit; font-weight: 700; }',
		'.reinvert { filter: invert(1) hue-rotate(180deg); }',
		'.guide { position: fixed; left: 0; right: 0; top: 0; height: 12px; margin-top: 6px; background: #ffd400; border-block: 2px solid #111; pointer-events: none; z-index: 2147482999; }',
		'.guide[hidden] { display: none; }',
		'.sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }',
		'@media (prefers-reduced-motion: no-preference) { .btn, .tgl, .step, .reset, .close { transition: background-color .15s, border-color .15s; } }',
		// Windows high contrast mode: keep borders and the icon visible
		'@media (forced-colors: active) { .btn, .tgl, .step, .reset, .close, .dlg { border: 2px solid ButtonText; } .btn svg path[fill], .btn svg circle { fill: ButtonText; } .btn svg path[stroke] { stroke: ButtonText; } .tgl[aria-pressed="true"] { border-width: 4px; } }',
		'@media (max-width: 480px) { .toggles { grid-template-columns: 1fr 1fr; } .tgl { min-height: 76px; font-size: 14px; } }',
		'@media (forced-colors: active) { .guide { background: Highlight; border-color: CanvasText; } }',
	].join( '\n' );

	var host, root, wrap, guide, btn, dlg, fontOut, fontDown, fontUp, status, opener;

	function el( html ) {
		var tpl = document.createElement( 'template' );
		tpl.innerHTML = html.trim();
		return tpl.content.firstElementChild;
	}

	function esc( s ) {
		return String( s ).replace( /[&<>"']/g, function ( c ) {
			return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[ c ];
		} );
	}

	function build() {
		host = document.createElement( 'div' );
		host.id = HOST_ID;
		root = host.attachShadow( { mode: 'open' } );

		var pos = String( config.position ).split( '-' );
		var vertical = 'top' === pos[ 0 ] ? 'top' : 'bottom';
		var side = [ 'end', 'left', 'right' ].indexOf( pos[ 1 ] ) > -1 ? pos[ 1 ] : 'start';

		var sizeBox = '<fieldset class="size"><legend>' + esc( t.fontSize ) + '</legend><div class="row">'
			+ '<button type="button" class="step" data-step="-1">' + ICONS.minus + '<span>' + esc( t.smaller ) + '</span></button>'
			+ '<output aria-hidden="true">100%</output>'
			+ '<button type="button" class="step" data-step="1">' + ICONS.plus + '<span>' + esc( t.larger ) + '</span></button>'
			+ '</div></fieldset>';

		// One section per group: heading + list of toggles (text size goes in the text group)
		var groups = GROUPS.map( function ( g ) {
			var items = TOGGLES.filter( function ( f ) {
				return f.group === g;
			} ).map( function ( f ) {
				return '<li><button type="button" class="tgl" data-key="' + f.key + '" aria-pressed="false">' + ICONS[ f.icon ] + ICONS.check + '<span>' + esc( t[ f.key ] ) + '</span></button></li>';
			} ).join( '' );
			return '<section class="group" aria-labelledby="a4a-tb-' + g + '"><h3 id="a4a-tb-' + g + '">' + esc( t[ g ] ) + '</h3>'
				+ ( 'groupText' === g ? sizeBox : '' )
				+ '<ul class="toggles">' + items + '</ul></section>';
		} ).join( '' );

		var hint = shortcut ? '<p class="hint">' + esc( t.shortcut ) + ' <kbd dir="ltr">' + shortcut + '</kbd></p>' : '';

		root.innerHTML = '<style>' + UI_CSS + '</style>'
			+ '<div class="wrap ' + vertical + ' ' + side + '" dir="' + dir + '" lang="' + lang + '" style="--off:' + ( parseInt( config.offset, 10 ) || 16 ) + 'px">'
			+ '<button type="button" class="btn" aria-label="' + esc( t.button ) + '" aria-haspopup="dialog" aria-expanded="false" aria-controls="a4a-tb-dialog"' + ( shortcut ? ' aria-keyshortcuts="' + shortcut + '"' : '' ) + '>' + ICONS.logo + '<span class="label" aria-hidden="true">' + esc( t.label ) + '</span></button>'
			+ '<div class="dlg" id="a4a-tb-dialog" role="dialog" aria-modal="true" aria-labelledby="a4a-tb-title" tabindex="-1" hidden>'
			+ '<div class="head"><h2 id="a4a-tb-title">' + esc( t.title ) + '</h2>'
			+ '<button type="button" class="close" aria-label="' + esc( t.close ) + '">' + ICONS.close + '</button></div>'
			+ '<div class="body">'
			+ groups
			+ '<button type="button" class="reset">' + ICONS.reset + '<span>' + esc( t.reset ) + '</span></button>'
			+ hint
			+ '</div>'
			+ '<p class="links">' + ( config.credit ? '<span class="credit">' + esc( t.credit ) + '</span>' : '' ) + '</p>'
			+ '</div>'
			// Outside the dialog, so "closed" is still announced after the dialog is hidden
			+ '<p class="sr" role="status"></p>'
			+ '</div>'
			+ '<div class="guide" aria-hidden="true" hidden></div>';

		wrap = root.querySelector( '.wrap' );
		guide = root.querySelector( '.guide' );
		btn = root.querySelector( '.btn' );
		dlg = root.querySelector( '.dlg' );
		fontOut = root.querySelector( 'output' );
		fontDown = root.querySelector( '[data-step="-1"]' );
		fontUp = root.querySelector( '[data-step="1"]' );
		status = root.querySelector( '[role="status"]' );

		// First visit: show the visible "Accessibility" label next to the icon
		btn.classList.toggle( 'show-label', ! state.seen );

		btn.addEventListener( 'click', function () {
			if ( dlg.hidden ) {
				open();
			} else {
				close( true );
			}
		} );
		root.querySelector( '.close' ).addEventListener( 'click', function () {
			close( true );
		} );
		root.querySelectorAll( '.step' ).forEach( function ( b ) {
			b.addEventListener( 'click', function () {
				if ( 'true' === b.getAttribute( 'aria-disabled' ) ) {
					return;
				}
				state.font = Math.max( 0, Math.min( FONT_STEPS.length - 1, state.font + parseInt( b.dataset.step, 10 ) ) );
				save();
				applyFont();
				syncUi();
				announce( t.fontStatus.replace( '%s', percent() ) );
			} );
		} );
		root.querySelectorAll( '.tgl' ).forEach( function ( b ) {
			b.addEventListener( 'click', function () {
				var key = b.dataset.key;
				state[ key ] = ! state[ key ];
				TOGGLES.forEach( function ( f ) {
					if ( f.key === key && f.excludes && state[ key ] ) {
						state[ f.excludes ] = false;
					}
				} );
				save();
				applyAll();
				syncUi();
			} );
		} );
		root.querySelector( '.reset' ).addEventListener( 'click', function () {
			var seen = state.seen;
			state = defaults();
			state.seen = seen;
			save();
			applyAll();
			syncUi();
			announce( t.resetDone );
		} );

		// Alt+key opens the toolbar from anywhere and closes it again
		if ( accessKey ) {
			document.addEventListener( 'keydown', function ( e ) {
				if ( e.altKey && ! e.ctrlKey && ! e.metaKey && ! e.shiftKey && ( 'Key' + accessKey === e.code || 'Digit' + accessKey === e.code ) ) {
					e.preventDefault();
					if ( dlg.hidden ) {
						open( deepActive() );
					} else {
						close( true );
					}
				}
			}, true );
		}

		root.addEventListener( 'keydown', function ( e ) {
			if ( dlg.hidden ) {
				return;
			}
			// Escape closes and returns focus to the button
			if ( 'Escape' === e.key ) {
				e.stopPropagation();
				close( true );
				return;
			}
			// Modal dialog: Tab and Shift+Tab go round inside it - it closes only with the close
			// button, Escape, the shortcut or a click outside
			if ( 'Tab' === e.key ) {
				var items = Array.prototype.filter.call( dlg.querySelectorAll( 'button, a[href]' ), function ( b ) {
					return b.getClientRects().length > 0;
				} );
				var first = items[ 0 ];
				var last = items[ items.length - 1 ];
				var current = root.activeElement;
				if ( e.shiftKey && ( current === first || current === dlg ) ) {
					e.preventDefault();
					last.focus();
				} else if ( ! e.shiftKey && current === last ) {
					e.preventDefault();
					dlg.scrollTop = 0;
					first.focus();
				}
			}
		} );
		// A click or tap outside closes it too
		document.addEventListener( 'pointerdown', function ( e ) {
			if ( ! dlg.hidden && e.composedPath().indexOf( host ) === -1 ) {
				close( false );
			}
		}, true );

		document.addEventListener( 'mousemove', function ( e ) {
			moveGuide( e.clientY );
		}, { passive: true } );
		document.addEventListener( 'touchmove', function ( e ) {
			if ( e.touches[ 0 ] ) {
				moveGuide( e.touches[ 0 ].clientY - 40 );
			}
		}, { passive: true } );

		insertHost();
		syncUi();
		applyAll();
	}

	// Put the toolbar early in the Tab order - after the page's skip link, which must stay first
	function insertHost() {
		var body = document.body;
		if ( 'end' === config.tabOrder ) {
			body.appendChild( host );
			return;
		}
		// Themes may print scripts before the skip link (Astra does), so those are passed over too
		var ref = body.firstElementChild;
		var after = null;
		while ( ref && ref.matches( 'script, style, noscript, template, link, meta, a.skip-link, a.waf-skip-link, a.skip-to-content, a[class*="skip-link"], a.screen-reader-text[href^="#"]' ) ) {
			if ( 'A' === ref.tagName ) {
				after = ref;
			}
			ref = ref.nextElementSibling;
		}
		body.insertBefore( host, after ? after.nextElementSibling : body.firstElementChild );
	}

	function percent() {
		return Math.round( FONT_STEPS[ state.font ] * 100 ) + '%';
	}

	function syncUi() {
		fontOut.textContent = percent();
		fontDown.setAttribute( 'aria-disabled', 0 === state.font ? 'true' : 'false' );
		fontUp.setAttribute( 'aria-disabled', FONT_STEPS.length - 1 === state.font ? 'true' : 'false' );
		root.querySelectorAll( '.tgl' ).forEach( function ( b ) {
			b.setAttribute( 'aria-pressed', state[ b.dataset.key ] ? 'true' : 'false' );
		} );
	}

	function announce( msg ) {
		// Clear first so the same message is read again
		status.textContent = '';
		window.setTimeout( function () {
			status.textContent = msg;
		}, 50 );
	}

	function deepActive() {
		var a = document.activeElement;
		while ( a && a.shadowRoot && a.shadowRoot.activeElement ) {
			a = a.shadowRoot.activeElement;
		}
		return a && a !== document.body && ! root.contains( a ) ? a : null;
	}

	/*
	 * The statement link exists only while the dialog is open: a link in the Shadow DOM ahead of
	 * the page's own links makes axe stop treating the page's skip link as a skip link.
	 */
	function setLinks( show ) {
		var p = root.querySelector( '.links' );
		var a = p.querySelector( 'a' );
		if ( show && ! a && config.statementUrl ) {
			a = document.createElement( 'a' );
			a.href = config.statementUrl;
			a.textContent = t.statement;
			p.insertBefore( a, p.firstChild );
		} else if ( ! show && a ) {
			a.remove();
		}
	}

	// from: where focus goes back to on close (the shortcut can open it from anywhere)
	function open( from ) {
		opener = from || null;
		setLinks( true );
		dlg.hidden = false;
		btn.setAttribute( 'aria-expanded', 'true' );
		if ( ! state.seen ) {
			state.seen = true;
			save();
			btn.classList.remove( 'show-label' );
		}
		// Focus the dialog itself, so screen readers read its name first
		dlg.focus();
	}

	function close( returnFocus ) {
		dlg.hidden = true;
		btn.setAttribute( 'aria-expanded', 'false' );
		setLinks( false );
		announce( t.closed );
		if ( returnFocus ) {
			( opener && opener.isConnected ? opener : btn ).focus();
		}
		opener = null;
	}

	/*
	 * The button is a fixed layer: if the element that gets keyboard focus ends up under it,
	 * scroll just enough to uncover it (WCAG 2.4.11 Focus Not Obscured). Not during a mouse
	 * press: the element would move away from the pointer and the click would be lost.
	 */
	var mousePressed = false;

	function keepFocusVisible( e ) {
		var target = e.target;
		if ( state.guide && target && target.getBoundingClientRect && ! ( host && ( host === target || host.contains( target ) ) ) ) {
			window.requestAnimationFrame( function () {
				moveGuide( target.getBoundingClientRect().bottom );
			} );
		}
		if ( mousePressed || ! btn || ! target || ! target.getBoundingClientRect || host.contains( target ) || target === host ) {
			return;
		}
		// After the browser's own scroll-into-view - and again once a smooth one has settled
		window.requestAnimationFrame( function () {
			uncover( target );
		} );
		setTimeout( function () {
			uncover( target );
		}, 400 );
	}

	function uncover( target ) {
		if ( document.activeElement !== target ) {
			return;
		}
		var r = target.getBoundingClientRect();
		// A tall target, like the <main> a skip link focuses, can't be hidden by the button - and scrolling past it would jump to the end of the page
		if ( r.height > window.innerHeight / 2 ) {
			return;
		}
		var b = btn.getBoundingClientRect();
		var overlap = r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top;
		if ( ! overlap ) {
			return;
		}
		if ( b.top > window.innerHeight / 2 ) {
			var delta = r.bottom - b.top + 12;
			var before = window.scrollY;
			window.scrollBy( { top: delta, behavior: 'instant' } );
			var missing = delta - ( window.scrollY - before );
			if ( missing > 1 ) {
				// End of the page: make room below the content, then scroll into it
				var body = document.body;
				body.style.paddingBottom = ( parseFloat( getComputedStyle( body ).paddingBottom ) + missing ) + 'px';
				window.scrollBy( { top: missing, behavior: 'instant' } );
			}
		} else {
			window.scrollBy( { top: -( b.bottom - r.top + 12 ), behavior: 'instant' } );
		}
	}

	/* ----------------------------------------------------------- start */

	function start() {
		injectPageCss();
		applyAll();
		build();
		document.addEventListener( 'focusin', keepFocusVisible );
		document.addEventListener( 'mousedown', function () {
			mousePressed = true;
		}, true );
		[ 'mouseup', 'keydown' ].forEach( function ( type ) {
			document.addEventListener( type, function () {
				mousePressed = false;
			}, true );
		} );
	}

	window.a4aToolbar = {
		open: function () {
			if ( dlg ) {
				open();
			}
		},
		close: function () {
			if ( dlg ) {
				close( false );
			}
		},
		version: '0.5.3',
	};

	// After DOMContentLoaded handlers of the page (e.g. a skip link added by script) have run
	if ( 'loading' === document.readyState ) {
		document.addEventListener( 'DOMContentLoaded', function () {
			window.setTimeout( start, 0 );
		} );
	} else {
		window.setTimeout( start, 0 );
	}
} )();

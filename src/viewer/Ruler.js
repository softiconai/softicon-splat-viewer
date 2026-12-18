// The ruler: with it on, two clicks on the scan (or Enter on the middle of the view) draw a line and say how long
// it is, in the unit the block's owner set with a real size (scan.measure: metres per unit of the scan). The points
// are in the scan's own coordinates, so turning or sizing the scan in the block changes nothing. In the editor the
// same ruler sets that real size: the block hears the two points' distance through an alsv:edit event.
import { Vector3 } from 'three';
import { metres } from '../utils/data';

const SVG = 'http://www.w3.org/2000/svg';

const make = ( doc, tag, className, parent ) => {
	const el = doc.createElement( tag );
	el.className = className;
	parent?.appendChild( el );
	return el;
};

export default class Ruler {
	constructor( viewer ) {
		this.viewer = viewer;
		const doc = viewer.el.ownerDocument;
		this.doc = doc;
		this.on = false;
		this.points = [];
		this.measure = { scale: 0, unit: 'cm' };
		// the line and its two ends, drawn over the canvas; screen readers get the status instead
		this.layer = make( doc, 'div', 'alsv_ruler', viewer.stage );
		this.layer.hidden = true;
		this.layer.setAttribute( 'aria-hidden', 'true' );
		const svg = doc.createElementNS( SVG, 'svg' );
		svg.setAttribute( 'class', 'alsv_ruler_line' );
		this.line = doc.createElementNS( SVG, 'line' );
		svg.appendChild( this.line );
		this.layer.appendChild( svg );
		this.ends = [ make( doc, 'span', 'alsv_ruler_end', this.layer ), make( doc, 'span', 'alsv_ruler_end', this.layer ) ];
		this.label = make( doc, 'span', 'alsv_ruler_label', this.layer );
		this.status = make( doc, 'div', 'alsv_ruler_status', viewer.stage );
		this.status.setAttribute( 'role', 'status' );
		this.status.hidden = true;
		this.events();
	}

	// the block's real size; allowed: the visitor's ruler button is there (the editor's setting needs none)
	set( measure, allowed ) {
		this.measure = measure;
		if ( this.on && ! allowed && ! this.setting ) {
			this.toggle( false );
		}
		this.draw();
	}

	// setting: the editor's "Set the real size", which tells the block the distance
	toggle( on, setting = false ) {
		const viewer = this.viewer;
		// the editor's setting stopped here (Esc): the block hears it
		if ( this.setting && ! on ) {
			viewer.spots.tell( 'measure', { stop: true } );
		}
		this.on = on;
		this.setting = on && setting;
		this.points = [];
		viewer.el.classList.toggle( 'alsv_measuring', on );
		this.layer.hidden = ! on;
		this.say( on ? viewer.messages.measureHint : '' );
		this.draw();
		viewer.tools.sync();
	}

	say( text ) {
		this.status.textContent = text;
		this.status.hidden = ! text;
	}

	events() {
		const viewer = this.viewer;
		const canvas = viewer.canvas;
		let start = null;
		// a click on the scan, not a drag (a drag still turns it); never while the editor places a hotspot
		viewer.listen( canvas, 'pointerdown', ( event ) => {
			start = this.on && ! viewer.placing && 0 === event.button ? [ event.clientX, event.clientY ] : null;
		} );
		viewer.listen( canvas, 'pointerup', ( event ) => {
			if ( start && this.on && Math.hypot( event.clientX - start[ 0 ], event.clientY - start[ 1 ] ) < 5 ) {
				this.add( event.clientX, event.clientY );
			}
			start = null;
		} );
		viewer.listen( canvas, 'keydown', ( event ) => {
			if ( ! this.on || viewer.placing || 'Enter' !== event.key ) {
				return;
			}
			event.preventDefault();
			const rect = canvas.getBoundingClientRect();
			this.add( rect.left + ( rect.width / 2 ), rect.top + ( rect.height / 2 ) );
		} );
		// Esc stops, from the scan or from the ruler's button
		viewer.listen( viewer.el, 'keydown', ( event ) => {
			if ( this.on && 'Escape' === event.key && ! viewer.placing ) {
				this.toggle( false );
			}
		} );
		// from the block editor: "Set the real size"
		viewer.listen( viewer.el, 'alsv:measure', ( event ) => this.toggle( !! event.detail?.on, true ) );
	}

	// a point under the click; a third click starts again
	add( x, y ) {
		const viewer = this.viewer;
		const point = viewer.ready ? viewer.spots.pick( x, y ) : null;
		if ( ! point ) {
			this.say( viewer.messages.measureMiss );
			return;
		}
		if ( 2 === this.points.length ) {
			this.points = [];
		}
		this.points.push( new Vector3( ...point ) );
		if ( 1 === this.points.length ) {
			this.say( viewer.messages.measureNext );
		} else {
			const distance = this.points[ 0 ].distanceTo( this.points[ 1 ] );
			const length = this.length( distance );
			this.say( length ? viewer.messages.distance( length ) : '' );
			if ( this.setting ) {
				viewer.spots.tell( 'measure', { distance: Math.round( distance * 1e6 ) / 1e6 } );
			}
		}
		this.draw();
	}

	// the distance in the block's unit, like "38.4 cm"; '' without a real size
	length( distance ) {
		const { scale, unit } = this.measure;
		if ( ! scale ) {
			return '';
		}
		const value = ( distance * scale ) / metres[ unit ];
		let format;
		try {
			format = new Intl.NumberFormat( this.doc.documentElement.lang || undefined, { maximumSignificantDigits: 3 } );
		} catch ( e ) {
			format = new Intl.NumberFormat( undefined, { maximumSignificantDigits: 3 } );
		}
		return format.format( value ) + ' ' + unit;
	}

	draw() {
		this.drawn = '';
		this.frame();
	}

	// every frame: the ends and the line where the points are on the screen now
	frame() {
		const { camera, mesh, stage } = this.viewer;
		if ( ! this.on || ! mesh ) {
			return;
		}
		const width = stage.clientWidth;
		const height = stage.clientHeight;
		const screen = this.points.map( ( point ) => {
			const at = point.clone().applyMatrix4( mesh.matrixWorld ).project( camera );
			return at.z > 1 || at.z < -1 ? null : [ ( at.x + 1 ) * width / 2, ( 1 - at.y ) * height / 2 ];
		} );
		const key = JSON.stringify( screen );
		if ( key === this.drawn ) {
			return;
		}
		this.drawn = key;
		this.ends.forEach( ( end, index ) => {
			end.hidden = ! screen[ index ];
			if ( screen[ index ] ) {
				end.style.transform = `translate(${ Math.round( screen[ index ][ 0 ] ) }px, ${ Math.round( screen[ index ][ 1 ] ) }px)`;
			}
		} );
		const both = screen[ 0 ] && screen[ 1 ];
		this.line.style.display = both ? '' : 'none';
		this.label.hidden = ! both || ! this.measure.scale;
		if ( both ) {
			[ [ 'x1', screen[ 0 ][ 0 ] ], [ 'y1', screen[ 0 ][ 1 ] ], [ 'x2', screen[ 1 ][ 0 ] ], [ 'y2', screen[ 1 ][ 1 ] ] ].forEach( ( [ name, value ] ) => this.line.setAttribute( name, Math.round( value ) ) );
			this.label.textContent = this.length( this.points[ 0 ].distanceTo( this.points[ 1 ] ) );
			this.label.style.transform = `translate(${ Math.round( ( screen[ 0 ][ 0 ] + screen[ 1 ][ 0 ] ) / 2 ) }px, ${ Math.round( ( screen[ 0 ][ 1 ] + screen[ 1 ][ 1 ] ) / 2 ) }px)`;
		}
	}

	destroy() {
		this.layer.remove();
		this.status.remove();
	}
}

import { __, sprintf } from '@wordpress/i18n';
import { useEffect, useState } from '@wordpress/element';
import { Button, SelectControl, TextControl } from '@wordpress/components';
import { FieldHead, Panel, ToggleRow } from '../../../vendor/softicon-tools/components/Panels';
import { maxScale, metres, num } from '../../../utils/data';
import { unitOptions } from '../../../utils/options';

// The ruler: visitors measure between two points, in the unit set here. A phone scan has no true size, so the
// owner sets it once: two points on the scan in the preview (Edit.js useMeasure()) and their real distance.
const MeasurePanel = ( { setAttributes, scan, measuring } ) => {
	const { scale, unit } = scan.measure;
	const { setting, setSetting, distance, setDistance } = measuring;
	const [ length, setLength ] = useState( '' );
	const [ lengthUnit, setLengthUnit ] = useState( unit );

	// a new pair of points asks for its length again
	useEffect( () => setLength( '' ), [ distance ] );

	const typed = num( String( length ).replace( ',', '.' ), 0.000001, 1000000, 6 );
	const save = () => {
		const realScale = num( ( typed * metres[ lengthUnit ] ) / distance, 0, maxScale, 6 );
		if ( realScale ) {
			setAttributes( { realScale, realUnit: lengthUnit } );
			setSetting( false );
			setDistance( 0 );
		}
	};
	const start = () => {
		setDistance( 0 );
		setLengthUnit( unit );
		setSetting( ! setting );
	};
	// one unit of the scan in the block's unit, for the status line
	const oneUnit = scale ? Math.round( ( scale / metres[ unit ] ) * 1000 ) / 1000 : 0;

	return <Panel id="measure" title={ __( 'Ruler', 'softicon-splat-viewer' ) }>
		<ToggleRow
			label={ __( 'Ruler for visitors', 'softicon-splat-viewer' ) }
			tip={ __( 'A ruler button: visitors click two points on the scan and read the distance between them. Splat surfaces are soft, so it says "about".', 'softicon-splat-viewer' ) }
			checked={ scan.toolbar.measure }
			onChange={ ( showMeasure ) => setAttributes( { showMeasure } ) }
		/>
		<div>
			<FieldHead label={ __( 'Real size', 'softicon-splat-viewer' ) } tip={ __( 'Phone scans have no true size. Press "Set the real size", click two points on the scan in the preview whose real distance you know (the width of a table, the height of a vase), then type that distance.', 'softicon-splat-viewer' ) } />
			<div className="alsvButtons">
				<Button variant={ setting ? 'secondary' : 'primary' } onClick={ start }>
					{ setting ? __( 'Stop', 'softicon-splat-viewer' ) : __( 'Set the real size', 'softicon-splat-viewer' ) }
				</Button>
				{ !! scale && ! setting && <Button variant="tertiary" onClick={ () => setAttributes( { realScale: 0 } ) }>{ __( 'Remove', 'softicon-splat-viewer' ) }</Button> }
			</div>
			{ setting && ! distance && <p className="alsvHelp">{ __( 'Click two points on the scan in the preview. With the keyboard: Enter on the preview marks the middle of the view, Esc stops.', 'softicon-splat-viewer' ) }</p> }
			{ ! setting && <p className="alsvHelp">
				{ scale
					? sprintf(
						// translators: %s: how long one unit of the 3D scan is, like 12.5 cm
						__( 'Set: one unit of the scan is %s.', 'softicon-splat-viewer' ),
						oneUnit + ' ' + unit
					)
					: __( 'Not set yet. Until it is, visitors get no ruler.', 'softicon-splat-viewer' ) }
			</p> }
		</div>
		{ setting && !! distance && <div className="alsvMeasure">
			<TextControl
				label={ __( 'Real distance between the two points', 'softicon-splat-viewer' ) }
				type="number"
				min={ 0 }
				step="any"
				value={ length }
				onChange={ setLength }
				__nextHasNoMarginBottom
				__next40pxDefaultSize
			/>
			<SelectControl
				label={ __( 'Unit', 'softicon-splat-viewer' ) }
				value={ lengthUnit }
				options={ unitOptions }
				onChange={ setLengthUnit }
				__nextHasNoMarginBottom
				__next40pxDefaultSize
			/>
			<div className="alsvButtons">
				<Button variant="primary" disabled={ ! typed } onClick={ save }>{ __( 'Save the real size', 'softicon-splat-viewer' ) }</Button>
			</div>
		</div> }
		{ !! scale && ! setting && <SelectControl
			label={ __( 'Unit visitors read', 'softicon-splat-viewer' ) }
			value={ unit }
			options={ unitOptions }
			onChange={ ( realUnit ) => setAttributes( { realUnit } ) }
			__nextHasNoMarginBottom
			__next40pxDefaultSize
		/> }
	</Panel>;
};

export default MeasurePanel;

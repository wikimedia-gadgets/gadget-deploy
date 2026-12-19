import { describe, expect, test } from '@jest/globals';
import { gadgetConfigurations } from '../gadget-conf';

const stringKeys = [ 'name', 'branch', 'branchUrl', 'credentialsFilePath', 'deployCommand' ];
const stringArrayKeys = [ 'instructions', 'wikis' ];
const optionalStringKeys = [ 'buildCommand' ];

describe( 'gadgetConfigurations', () => {
	test( 'is a non-empty plain object', () => {
		expect( Object.prototype.toString.call( gadgetConfigurations ) ).toBe( '[object Object]' );
		expect( Object.keys( gadgetConfigurations ) ).not.toHaveLength( 0 );
	} );

	describe.each( Object.entries( gadgetConfigurations ) )( '%s', ( _key, gadget ) => {
		const values = gadget as unknown as Record<string, unknown>;

		test( 'has all required keys and no unknown keys', () => {
			const keys = Object.keys( values ).filter( ( key ) => !optionalStringKeys.includes( key ) );
			expect( keys.sort() ).toEqual( [ ...stringKeys, ...stringArrayKeys ].sort() );
		} );

		test.each( stringKeys )( '%s is a string', ( key ) => {
			expect( typeof values[ key ] ).toBe( 'string' );
		} );

		test.each( optionalStringKeys )( '%s is a string if present', ( key ) => {
			if ( key in values ) {
				expect( typeof values[ key ] ).toBe( 'string' );
			}
		} );

		test.each( stringArrayKeys )( '%s is an array of strings', ( key ) => {
			const value = values[ key ];
			expect( Array.isArray( value ) ).toBe( true );
			expect( ( value as unknown[] ).filter( ( item ) => typeof item !== 'string' ) ).toEqual( [] );
		} );
	} );
} );

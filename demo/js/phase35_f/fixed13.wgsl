// Spark Radix portable kernels and Three.js r187. See NOTICE.txt.
// Three.js r187 - Node System

// directives

// system
var<private> instanceIndex : u32;

// locals
var<workgroup> WorkgroupArray_13746: array< atomic<u32>, 256 >;

// structs

// uniforms

struct nodeUniform0Struct {
	value : array< u32 >
};
@binding( 0 ) @group( 0 )
var<storage, read_write> nodeUniform0 : nodeUniform0Struct;

struct nodeUniform2Struct {
	value : array< u32 >
};
@binding( 2 ) @group( 0 )
var<storage, read_write> nodeUniform2 : nodeUniform2Struct;

struct nodeUniform3Struct {
	value : array< u32 >
};
@binding( 3 ) @group( 0 )
var<storage, read_write> nodeUniform3 : nodeUniform3Struct;

// vars

// codes

@compute @workgroup_size( 256, 1, 1 )
fn main( @builtin( global_invocation_id ) globalId : vec3<u32>,
	@builtin( workgroup_id ) workgroupId : vec3<u32>,
	@builtin( local_invocation_id ) localId : vec3<u32>,
	@builtin( num_workgroups ) numWorkgroups : vec3<u32> ) {

	// local vars

	var nodeVar0 : u32;
	var nodeVar1 : u32;

	// system
	instanceIndex = globalId.x
		+ globalId.y * ( 256 * numWorkgroups.x )
		+ globalId.z * ( 256 * numWorkgroups.x ) * ( 1 * numWorkgroups.y );

	// flow
	// code

	// flow -> radix_sortHistogram_24
	nodeVar0 = localId.x;
	atomicStore( &WorkgroupArray_13746[ nodeVar0 ], 0u );
	workgroupBarrier();
	nodeVar1 = ( ( workgroupId.x * 2048u ) + ( nodeVar0 * 8u ) );
	let nodeConst0 = ( nodeVar1 + 0u );
	let nodeConst1 = min( nodeUniform0.value[ 0u ], nodeUniform0.value[ 1u ] );

	if ( ( nodeConst0 < nodeConst1 ) ) {

		atomicAdd( &WorkgroupArray_13746[ ( ( nodeUniform2.value[ nodeConst0 ] >> 24u ) & 255u ) ], 1u );

	}

	let nodeConst2 = ( nodeVar1 + 1u );

	if ( ( nodeConst2 < nodeConst1 ) ) {

		atomicAdd( &WorkgroupArray_13746[ ( ( nodeUniform2.value[ nodeConst2 ] >> 24u ) & 255u ) ], 1u );

	}

	let nodeConst3 = ( nodeVar1 + 2u );

	if ( ( nodeConst3 < nodeConst1 ) ) {

		atomicAdd( &WorkgroupArray_13746[ ( ( nodeUniform2.value[ nodeConst3 ] >> 24u ) & 255u ) ], 1u );

	}

	let nodeConst4 = ( nodeVar1 + 3u );

	if ( ( nodeConst4 < nodeConst1 ) ) {

		atomicAdd( &WorkgroupArray_13746[ ( ( nodeUniform2.value[ nodeConst4 ] >> 24u ) & 255u ) ], 1u );

	}

	let nodeConst5 = ( nodeVar1 + 4u );

	if ( ( nodeConst5 < nodeConst1 ) ) {

		atomicAdd( &WorkgroupArray_13746[ ( ( nodeUniform2.value[ nodeConst5 ] >> 24u ) & 255u ) ], 1u );

	}

	let nodeConst6 = ( nodeVar1 + 5u );

	if ( ( nodeConst6 < nodeConst1 ) ) {

		atomicAdd( &WorkgroupArray_13746[ ( ( nodeUniform2.value[ nodeConst6 ] >> 24u ) & 255u ) ], 1u );

	}

	let nodeConst7 = ( nodeVar1 + 6u );

	if ( ( nodeConst7 < nodeConst1 ) ) {

		atomicAdd( &WorkgroupArray_13746[ ( ( nodeUniform2.value[ nodeConst7 ] >> 24u ) & 255u ) ], 1u );

	}

	let nodeConst8 = ( nodeVar1 + 7u );

	if ( ( nodeConst8 < nodeConst1 ) ) {

		atomicAdd( &WorkgroupArray_13746[ ( ( nodeUniform2.value[ nodeConst8 ] >> 24u ) & 255u ) ], 1u );

	}

	workgroupBarrier();
	let nodeConst9 = atomicLoad( &WorkgroupArray_13746[ nodeVar0 ] );
	nodeUniform3.value[ ( ( nodeVar0 * max( ( ( nodeConst1 + 2047u ) / 2048u ), 1u ) ) + workgroupId.x ) ] = nodeConst9;

}

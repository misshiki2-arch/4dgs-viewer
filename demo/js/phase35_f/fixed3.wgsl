// Spark Radix portable kernels and Three.js r187. See NOTICE.txt.
// Three.js r187 - Node System

// directives

// system
var<private> instanceIndex : u32;

// locals

// structs

// uniforms

struct nodeUniform0Struct {
	value : array< u32 >
};
@binding( 0 ) @group( 0 )
var<storage, read_write> nodeUniform0 : nodeUniform0Struct;

struct nodeUniform1Struct {
	value : array< u32 >
};
@binding( 1 ) @group( 0 )
var<storage, read_write> nodeUniform1 : nodeUniform1Struct;

// vars

// codes

@compute @workgroup_size( 1, 1, 1 )
fn main( @builtin( global_invocation_id ) globalId : vec3<u32>,
	@builtin( workgroup_id ) workgroupId : vec3<u32>,
	@builtin( local_invocation_id ) localId : vec3<u32>,
	@builtin( num_workgroups ) numWorkgroups : vec3<u32> ) {

	// local vars

	// system
	instanceIndex = globalId.x
		+ globalId.y * ( 1 * numWorkgroups.x )
		+ globalId.z * ( 1 * numWorkgroups.x ) * ( 1 * numWorkgroups.y );

	// flow
	// code

	// flow -> radix_sortIndirectArgs
	nodeUniform0.value[ 0u ] = max( ( ( min( nodeUniform1.value[ 0u ], nodeUniform1.value[ 1u ] ) + 2047u ) / 2048u ), 1u );
	nodeUniform0.value[ 1u ] = 1u;
	nodeUniform0.value[ 2u ] = 1u;
	nodeUniform0.value[ 3u ] = 0u;

}

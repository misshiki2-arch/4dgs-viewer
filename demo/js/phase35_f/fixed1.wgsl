// Spark Radix portable kernels and Three.js r187. See NOTICE.txt.
@group(0) @binding(0) var<uniform> frame:array<vec4u,16>;
// Three.js r187 - Node System

// directives

// system
var<private> instanceIndex : u32;

// locals
var<workgroup> WorkgroupArray_1244: array< u32, 256 >;

// structs

// uniforms

struct nodeUniform1Struct {
	value : array< u32 >
};
@binding( 1 ) @group( 0 )
var<storage, read_write> nodeUniform1 : nodeUniform1Struct;

struct nodeUniform2Struct {
	value : array< u32 >
};
@binding( 2 ) @group( 0 )
var<storage, read_write> nodeUniform2 : nodeUniform2Struct;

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
	var nodeVar2 : u32;
	var nodeVar3 : bool;
	var nodeVar4 : u32;
	var nodeVar5 : u32;
	var nodeVar6 : u32;
	var nodeVar7 : u32;
	var nodeVar8 : u32;
	var nodeVar9 : u32;
	var nodeVar10 : u32;
	var nodeVar11 : u32;
	var nodeVar12 : u32;
	var nodeVar13 : u32;
	var nodeVar14 : u32;
	var nodeVar15 : u32;
	var nodeVar16 : u32;
	var nodeVar17 : u32;
	var nodeVar18 : u32;
	var nodeVar19 : u32;
	var nodeVar20 : u32;
	var nodeVar21 : u32;
	var nodeVar22 : u32;
	var nodeVar23 : u32;

	// system
	instanceIndex = globalId.x
		+ globalId.y * ( 256 * numWorkgroups.x )
		+ globalId.z * ( 256 * numWorkgroups.x ) * ( 1 * numWorkgroups.y );

	// flow
	// code

	// flow -> radix_compactScan
	nodeVar0 = localId.x;
	nodeVar1 = 0u;

	for ( var i : u32 = 0u; i < ((frame[11].z + 2047u) / 2048u); i += 256u ) {

		nodeVar2 = ( i + nodeVar0 );
		nodeVar3 = ( nodeVar2 < ((frame[11].z + 2047u) / 2048u) );

		if ( nodeVar3 ) {

			nodeVar4 = nodeUniform1.value[ nodeVar2 ];

		} else {

			nodeVar4 = 0u;

		}

		nodeVar5 = nodeVar4;
		WorkgroupArray_1244[ nodeVar0 ] = nodeVar5;
		workgroupBarrier();

		if ( ( nodeVar0 >= 1u ) ) {

			nodeVar6 = WorkgroupArray_1244[ ( nodeVar0 - 1u ) ];

		} else {

			nodeVar6 = 0u;

		}

		nodeVar7 = nodeVar6;
		workgroupBarrier();
		WorkgroupArray_1244[ nodeVar0 ] = ( WorkgroupArray_1244[ nodeVar0 ] + nodeVar7 );
		workgroupBarrier();

		if ( ( nodeVar0 >= 2u ) ) {

			nodeVar8 = WorkgroupArray_1244[ ( nodeVar0 - 2u ) ];

		} else {

			nodeVar8 = 0u;

		}

		nodeVar9 = nodeVar8;
		workgroupBarrier();
		WorkgroupArray_1244[ nodeVar0 ] = ( WorkgroupArray_1244[ nodeVar0 ] + nodeVar9 );
		workgroupBarrier();

		if ( ( nodeVar0 >= 4u ) ) {

			nodeVar10 = WorkgroupArray_1244[ ( nodeVar0 - 4u ) ];

		} else {

			nodeVar10 = 0u;

		}

		nodeVar11 = nodeVar10;
		workgroupBarrier();
		WorkgroupArray_1244[ nodeVar0 ] = ( WorkgroupArray_1244[ nodeVar0 ] + nodeVar11 );
		workgroupBarrier();

		if ( ( nodeVar0 >= 8u ) ) {

			nodeVar12 = WorkgroupArray_1244[ ( nodeVar0 - 8u ) ];

		} else {

			nodeVar12 = 0u;

		}

		nodeVar13 = nodeVar12;
		workgroupBarrier();
		WorkgroupArray_1244[ nodeVar0 ] = ( WorkgroupArray_1244[ nodeVar0 ] + nodeVar13 );
		workgroupBarrier();

		if ( ( nodeVar0 >= 16u ) ) {

			nodeVar14 = WorkgroupArray_1244[ ( nodeVar0 - 16u ) ];

		} else {

			nodeVar14 = 0u;

		}

		nodeVar15 = nodeVar14;
		workgroupBarrier();
		WorkgroupArray_1244[ nodeVar0 ] = ( WorkgroupArray_1244[ nodeVar0 ] + nodeVar15 );
		workgroupBarrier();

		if ( ( nodeVar0 >= 32u ) ) {

			nodeVar16 = WorkgroupArray_1244[ ( nodeVar0 - 32u ) ];

		} else {

			nodeVar16 = 0u;

		}

		nodeVar17 = nodeVar16;
		workgroupBarrier();
		WorkgroupArray_1244[ nodeVar0 ] = ( WorkgroupArray_1244[ nodeVar0 ] + nodeVar17 );
		workgroupBarrier();

		if ( ( nodeVar0 >= 64u ) ) {

			nodeVar18 = WorkgroupArray_1244[ ( nodeVar0 - 64u ) ];

		} else {

			nodeVar18 = 0u;

		}

		nodeVar19 = nodeVar18;
		workgroupBarrier();
		WorkgroupArray_1244[ nodeVar0 ] = ( WorkgroupArray_1244[ nodeVar0 ] + nodeVar19 );
		workgroupBarrier();

		if ( ( nodeVar0 >= 128u ) ) {

			nodeVar20 = WorkgroupArray_1244[ ( nodeVar0 - 128u ) ];

		} else {

			nodeVar20 = 0u;

		}

		nodeVar21 = nodeVar20;
		workgroupBarrier();
		WorkgroupArray_1244[ nodeVar0 ] = ( WorkgroupArray_1244[ nodeVar0 ] + nodeVar21 );
		workgroupBarrier();
		nodeVar22 = WorkgroupArray_1244[ nodeVar0 ];
		nodeVar23 = WorkgroupArray_1244[ 255u ];
		workgroupBarrier();

		if ( nodeVar3 ) {

			nodeUniform1.value[ nodeVar2 ] = ( nodeVar1 + ( nodeVar22 - nodeVar5 ) );

		}

		nodeVar1 = ( nodeVar1 + nodeVar23 );

	}

	if ( ( nodeVar0 == 0u ) ) {

		nodeUniform2.value[ 0u ] = nodeVar1;

	}

}

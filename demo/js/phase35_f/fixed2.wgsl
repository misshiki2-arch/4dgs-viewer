// Spark Radix portable kernels and Three.js r187. See NOTICE.txt.
@group(0) @binding(0) var<uniform> frame:array<vec4u,16>;
// Three.js r187 - Node System

// directives

// system
var<private> instanceIndex : u32;

// locals
var<workgroup> WorkgroupArray_1420: array< u32, 256 >;

// structs

// uniforms

struct nodeUniform1Struct {
	value : array< u32 >
};
@binding( 1 ) @group( 0 )
var<storage, read_write> nodeUniform1 : nodeUniform1Struct;

struct nodeUniform3Struct {
	value : array< u32 >
};
@binding( 2 ) @group( 0 )
var<storage, read_write> nodeUniform3 : nodeUniform3Struct;

struct nodeUniform4Struct {
	value : array< u32 >
};
@binding( 3 ) @group( 0 )
var<storage, read_write> nodeUniform4 : nodeUniform4Struct;

struct nodeUniform5Struct {
	value : array< u32 >
};
@binding( 4 ) @group( 0 )
var<storage, read_write> nodeUniform5 : nodeUniform5Struct;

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
	var nodeVar3 : u32;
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
	var nodeVar24 : u32;
	var nodeVar25 : u32;
	var nodeVar26 : u32;
	var nodeVar27 : u32;
	var nodeVar28 : u32;
	var nodeVar29 : u32;
	var nodeVar30 : u32;
	var nodeVar31 : u32;
	var nodeVar32 : u32;
	var nodeVar33 : u32;
	var nodeVar34 : u32;
	var nodeVar35 : u32;
	var nodeVar36 : u32;
	var nodeVar37 : u32;
	var nodeVar38 : u32;
	var nodeVar39 : u32;
	var nodeVar40 : u32;
	var nodeVar41 : u32;
	var nodeVar42 : u32;
	var nodeVar43 : u32;
	var nodeVar44 : u32;
	var nodeVar45 : u32;
	var nodeVar46 : u32;

	// system
	instanceIndex = globalId.x
		+ globalId.y * ( 256 * numWorkgroups.x )
		+ globalId.z * ( 256 * numWorkgroups.x ) * ( 1 * numWorkgroups.y );

	// flow
	// code

	// flow -> radix_compactScatter
	nodeVar0 = localId.x;
	nodeVar1 = ( ( workgroupId.x * 2048u ) + ( nodeVar0 * 8u ) );
	nodeVar2 = 0u;
	let nodeConst0 = ( nodeVar1 + 0u );

	if ( ( ( nodeConst0 < frame[11].z ) && ( nodeUniform1.value[ min( nodeConst0, (frame[11].z - 1u) ) ] != 4294967295u ) ) ) {

		nodeVar3 = 1u;

	} else {

		nodeVar3 = 0u;

	}

	nodeVar2 = ( nodeVar2 + nodeVar3 );
	let nodeConst1 = ( nodeVar1 + 1u );

	if ( ( ( nodeConst1 < frame[11].z ) && ( nodeUniform1.value[ min( nodeConst1, (frame[11].z - 1u) ) ] != 4294967295u ) ) ) {

		nodeVar4 = 1u;

	} else {

		nodeVar4 = 0u;

	}

	nodeVar2 = ( nodeVar2 + nodeVar4 );
	let nodeConst2 = ( nodeVar1 + 2u );

	if ( ( ( nodeConst2 < frame[11].z ) && ( nodeUniform1.value[ min( nodeConst2, (frame[11].z - 1u) ) ] != 4294967295u ) ) ) {

		nodeVar5 = 1u;

	} else {

		nodeVar5 = 0u;

	}

	nodeVar2 = ( nodeVar2 + nodeVar5 );
	let nodeConst3 = ( nodeVar1 + 3u );

	if ( ( ( nodeConst3 < frame[11].z ) && ( nodeUniform1.value[ min( nodeConst3, (frame[11].z - 1u) ) ] != 4294967295u ) ) ) {

		nodeVar6 = 1u;

	} else {

		nodeVar6 = 0u;

	}

	nodeVar2 = ( nodeVar2 + nodeVar6 );
	let nodeConst4 = ( nodeVar1 + 4u );

	if ( ( ( nodeConst4 < frame[11].z ) && ( nodeUniform1.value[ min( nodeConst4, (frame[11].z - 1u) ) ] != 4294967295u ) ) ) {

		nodeVar7 = 1u;

	} else {

		nodeVar7 = 0u;

	}

	nodeVar2 = ( nodeVar2 + nodeVar7 );
	let nodeConst5 = ( nodeVar1 + 5u );

	if ( ( ( nodeConst5 < frame[11].z ) && ( nodeUniform1.value[ min( nodeConst5, (frame[11].z - 1u) ) ] != 4294967295u ) ) ) {

		nodeVar8 = 1u;

	} else {

		nodeVar8 = 0u;

	}

	nodeVar2 = ( nodeVar2 + nodeVar8 );
	let nodeConst6 = ( nodeVar1 + 6u );

	if ( ( ( nodeConst6 < frame[11].z ) && ( nodeUniform1.value[ min( nodeConst6, (frame[11].z - 1u) ) ] != 4294967295u ) ) ) {

		nodeVar9 = 1u;

	} else {

		nodeVar9 = 0u;

	}

	nodeVar2 = ( nodeVar2 + nodeVar9 );
	let nodeConst7 = ( nodeVar1 + 7u );

	if ( ( ( nodeConst7 < frame[11].z ) && ( nodeUniform1.value[ min( nodeConst7, (frame[11].z - 1u) ) ] != 4294967295u ) ) ) {

		nodeVar10 = 1u;

	} else {

		nodeVar10 = 0u;

	}

	nodeVar2 = ( nodeVar2 + nodeVar10 );
	nodeVar11 = nodeVar2;
	WorkgroupArray_1420[ nodeVar0 ] = nodeVar11;
	workgroupBarrier();

	if ( ( nodeVar0 >= 1u ) ) {

		nodeVar12 = WorkgroupArray_1420[ ( nodeVar0 - 1u ) ];

	} else {

		nodeVar12 = 0u;

	}

	nodeVar13 = nodeVar12;
	workgroupBarrier();
	WorkgroupArray_1420[ nodeVar0 ] = ( WorkgroupArray_1420[ nodeVar0 ] + nodeVar13 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 2u ) ) {

		nodeVar14 = WorkgroupArray_1420[ ( nodeVar0 - 2u ) ];

	} else {

		nodeVar14 = 0u;

	}

	nodeVar15 = nodeVar14;
	workgroupBarrier();
	WorkgroupArray_1420[ nodeVar0 ] = ( WorkgroupArray_1420[ nodeVar0 ] + nodeVar15 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 4u ) ) {

		nodeVar16 = WorkgroupArray_1420[ ( nodeVar0 - 4u ) ];

	} else {

		nodeVar16 = 0u;

	}

	nodeVar17 = nodeVar16;
	workgroupBarrier();
	WorkgroupArray_1420[ nodeVar0 ] = ( WorkgroupArray_1420[ nodeVar0 ] + nodeVar17 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 8u ) ) {

		nodeVar18 = WorkgroupArray_1420[ ( nodeVar0 - 8u ) ];

	} else {

		nodeVar18 = 0u;

	}

	nodeVar19 = nodeVar18;
	workgroupBarrier();
	WorkgroupArray_1420[ nodeVar0 ] = ( WorkgroupArray_1420[ nodeVar0 ] + nodeVar19 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 16u ) ) {

		nodeVar20 = WorkgroupArray_1420[ ( nodeVar0 - 16u ) ];

	} else {

		nodeVar20 = 0u;

	}

	nodeVar21 = nodeVar20;
	workgroupBarrier();
	WorkgroupArray_1420[ nodeVar0 ] = ( WorkgroupArray_1420[ nodeVar0 ] + nodeVar21 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 32u ) ) {

		nodeVar22 = WorkgroupArray_1420[ ( nodeVar0 - 32u ) ];

	} else {

		nodeVar22 = 0u;

	}

	nodeVar23 = nodeVar22;
	workgroupBarrier();
	WorkgroupArray_1420[ nodeVar0 ] = ( WorkgroupArray_1420[ nodeVar0 ] + nodeVar23 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 64u ) ) {

		nodeVar24 = WorkgroupArray_1420[ ( nodeVar0 - 64u ) ];

	} else {

		nodeVar24 = 0u;

	}

	nodeVar25 = nodeVar24;
	workgroupBarrier();
	WorkgroupArray_1420[ nodeVar0 ] = ( WorkgroupArray_1420[ nodeVar0 ] + nodeVar25 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 128u ) ) {

		nodeVar26 = WorkgroupArray_1420[ ( nodeVar0 - 128u ) ];

	} else {

		nodeVar26 = 0u;

	}

	nodeVar27 = nodeVar26;
	workgroupBarrier();
	WorkgroupArray_1420[ nodeVar0 ] = ( WorkgroupArray_1420[ nodeVar0 ] + nodeVar27 );
	workgroupBarrier();
	nodeVar28 = WorkgroupArray_1420[ nodeVar0 ];
	nodeVar29 = WorkgroupArray_1420[ 255u ];
	workgroupBarrier();
	nodeVar30 = ( nodeUniform3.value[ workgroupId.x ] + ( nodeVar28 - nodeVar11 ) );
	nodeVar31 = ( nodeVar1 + 0u );
	nodeVar32 = nodeUniform1.value[ min( nodeVar31, (frame[11].z - 1u) ) ];

	if ( ( ( nodeVar31 < frame[11].z ) && ( nodeVar32 != 4294967295u ) ) ) {

		if (nodeVar30 < frame[11].w) { nodeUniform4.value[ nodeVar30 ] = nodeVar32;
		nodeUniform5.value[ nodeVar30 ] = nodeVar31; }
		nodeVar30 = ( nodeVar30 + 1u );

	}

	nodeVar33 = ( nodeVar1 + 1u );
	nodeVar34 = nodeUniform1.value[ min( nodeVar33, (frame[11].z - 1u) ) ];

	if ( ( ( nodeVar33 < frame[11].z ) && ( nodeVar34 != 4294967295u ) ) ) {

		if (nodeVar30 < frame[11].w) { nodeUniform4.value[ nodeVar30 ] = nodeVar34;
		nodeUniform5.value[ nodeVar30 ] = nodeVar33; }
		nodeVar30 = ( nodeVar30 + 1u );

	}

	nodeVar35 = ( nodeVar1 + 2u );
	nodeVar36 = nodeUniform1.value[ min( nodeVar35, (frame[11].z - 1u) ) ];

	if ( ( ( nodeVar35 < frame[11].z ) && ( nodeVar36 != 4294967295u ) ) ) {

		if (nodeVar30 < frame[11].w) { nodeUniform4.value[ nodeVar30 ] = nodeVar36;
		nodeUniform5.value[ nodeVar30 ] = nodeVar35; }
		nodeVar30 = ( nodeVar30 + 1u );

	}

	nodeVar37 = ( nodeVar1 + 3u );
	nodeVar38 = nodeUniform1.value[ min( nodeVar37, (frame[11].z - 1u) ) ];

	if ( ( ( nodeVar37 < frame[11].z ) && ( nodeVar38 != 4294967295u ) ) ) {

		if (nodeVar30 < frame[11].w) { nodeUniform4.value[ nodeVar30 ] = nodeVar38;
		nodeUniform5.value[ nodeVar30 ] = nodeVar37; }
		nodeVar30 = ( nodeVar30 + 1u );

	}

	nodeVar39 = ( nodeVar1 + 4u );
	nodeVar40 = nodeUniform1.value[ min( nodeVar39, (frame[11].z - 1u) ) ];

	if ( ( ( nodeVar39 < frame[11].z ) && ( nodeVar40 != 4294967295u ) ) ) {

		if (nodeVar30 < frame[11].w) { nodeUniform4.value[ nodeVar30 ] = nodeVar40;
		nodeUniform5.value[ nodeVar30 ] = nodeVar39; }
		nodeVar30 = ( nodeVar30 + 1u );

	}

	nodeVar41 = ( nodeVar1 + 5u );
	nodeVar42 = nodeUniform1.value[ min( nodeVar41, (frame[11].z - 1u) ) ];

	if ( ( ( nodeVar41 < frame[11].z ) && ( nodeVar42 != 4294967295u ) ) ) {

		if (nodeVar30 < frame[11].w) { nodeUniform4.value[ nodeVar30 ] = nodeVar42;
		nodeUniform5.value[ nodeVar30 ] = nodeVar41; }
		nodeVar30 = ( nodeVar30 + 1u );

	}

	nodeVar43 = ( nodeVar1 + 6u );
	nodeVar44 = nodeUniform1.value[ min( nodeVar43, (frame[11].z - 1u) ) ];

	if ( ( ( nodeVar43 < frame[11].z ) && ( nodeVar44 != 4294967295u ) ) ) {

		if (nodeVar30 < frame[11].w) { nodeUniform4.value[ nodeVar30 ] = nodeVar44;
		nodeUniform5.value[ nodeVar30 ] = nodeVar43; }
		nodeVar30 = ( nodeVar30 + 1u );

	}

	nodeVar45 = ( nodeVar1 + 7u );
	nodeVar46 = nodeUniform1.value[ min( nodeVar45, (frame[11].z - 1u) ) ];

	if ( ( ( nodeVar45 < frame[11].z ) && ( nodeVar46 != 4294967295u ) ) ) {

		if (nodeVar30 < frame[11].w) { nodeUniform4.value[ nodeVar30 ] = nodeVar46;
		nodeUniform5.value[ nodeVar30 ] = nodeVar45; }
		nodeVar30 = ( nodeVar30 + 1u );

	}

}

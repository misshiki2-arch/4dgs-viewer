// Spark Radix portable kernels and Three.js r187. See NOTICE.txt.
// Three.js r187 - Node System

// directives

// system
var<private> instanceIndex : u32;

// locals
var<workgroup> WorkgroupArray_14069: array< u32, 256 >;
var<workgroup> WorkgroupArray_14071: array< u32, 256 >;
var<workgroup> WorkgroupArray_14068: array< u32, 2048 >;
var<workgroup> WorkgroupArray_14070: array< u32, 256 >;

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

struct nodeUniform4Struct {
	value : array< u32 >
};
@binding( 4 ) @group( 0 )
var<storage, read_write> nodeUniform4 : nodeUniform4Struct;

struct nodeUniform5Struct {
	value : array< u32 >
};
@binding( 5 ) @group( 0 )
var<storage, read_write> nodeUniform5 : nodeUniform5Struct;

struct nodeUniform6Struct {
	value : array< u32 >
};
@binding( 6 ) @group( 0 )
var<storage, read_write> nodeUniform6 : nodeUniform6Struct;

struct nodeUniform7Struct {
	value : array< u32 >
};
@binding( 7 ) @group( 0 )
var<storage, read_write> nodeUniform7 : nodeUniform7Struct;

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
	var nodeVar47 : u32;
	var nodeVar48 : u32;
	var nodeVar49 : u32;
	var nodeVar50 : u32;
	var nodeVar51 : u32;
	var nodeVar52 : u32;
	var nodeVar53 : u32;
	var nodeVar54 : u32;
	var nodeVar55 : u32;
	var nodeVar56 : u32;
	var nodeVar57 : u32;
	var nodeVar58 : u32;
	var nodeVar59 : u32;
	var nodeVar60 : u32;
	var nodeVar61 : u32;
	var nodeVar62 : u32;
	var nodeVar63 : u32;
	var nodeVar64 : u32;
	var nodeVar65 : u32;
	var nodeVar66 : u32;
	var nodeVar67 : u32;
	var nodeVar68 : u32;
	var nodeVar69 : u32;
	var nodeVar70 : u32;
	var nodeVar71 : u32;
	var nodeVar72 : u32;
	var nodeVar73 : u32;
	var nodeVar74 : u32;
	var nodeVar75 : u32;
	var nodeVar76 : u32;
	var nodeVar77 : u32;
	var nodeVar78 : u32;
	var nodeVar79 : u32;
	var nodeVar80 : u32;
	var nodeVar81 : u32;
	var nodeVar82 : u32;
	var nodeVar83 : u32;
	var nodeVar84 : u32;
	var nodeVar85 : u32;
	var nodeVar86 : u32;
	var nodeVar87 : u32;
	var nodeVar88 : u32;
	var nodeVar89 : u32;
	var nodeVar90 : u32;
	var nodeVar91 : u32;
	var nodeVar92 : u32;
	var nodeVar93 : u32;
	var nodeVar94 : u32;
	var nodeVar95 : u32;
	var nodeVar96 : u32;
	var nodeVar97 : u32;
	var nodeVar98 : u32;
	var nodeVar99 : u32;
	var nodeVar100 : u32;
	var nodeVar101 : u32;
	var nodeVar102 : u32;
	var nodeVar103 : u32;
	var nodeVar104 : u32;
	var nodeVar105 : u32;
	var nodeVar106 : u32;
	var nodeVar107 : u32;
	var nodeVar108 : u32;
	var nodeVar109 : u32;
	var nodeVar110 : u32;
	var nodeVar111 : u32;
	var nodeVar112 : u32;
	var nodeVar113 : u32;
	var nodeVar114 : u32;
	var nodeVar115 : u32;
	var nodeVar116 : u32;
	var nodeVar117 : u32;
	var nodeVar118 : u32;
	var nodeVar119 : u32;
	var nodeVar120 : u32;
	var nodeVar121 : u32;
	var nodeVar122 : u32;
	var nodeVar123 : u32;
	var nodeVar124 : u32;
	var nodeVar125 : u32;
	var nodeVar126 : u32;
	var nodeVar127 : u32;
	var nodeVar128 : u32;
	var nodeVar129 : u32;
	var nodeVar130 : u32;
	var nodeVar131 : u32;
	var nodeVar132 : u32;
	var nodeVar133 : u32;
	var nodeVar134 : u32;
	var nodeVar135 : u32;
	var nodeVar136 : u32;
	var nodeVar137 : u32;
	var nodeVar138 : u32;
	var nodeVar139 : u32;
	var nodeVar140 : u32;
	var nodeVar141 : u32;
	var nodeVar142 : u32;
	var nodeVar143 : u32;
	var nodeVar144 : u32;
	var nodeVar145 : u32;
	var nodeVar146 : u32;
	var nodeVar147 : u32;
	var nodeVar148 : u32;
	var nodeVar149 : u32;
	var nodeVar150 : u32;
	var nodeVar151 : u32;
	var nodeVar152 : u32;
	var nodeVar153 : u32;
	var nodeVar154 : u32;
	var nodeVar155 : u32;
	var nodeVar156 : u32;
	var nodeVar157 : u32;
	var nodeVar158 : u32;
	var nodeVar159 : u32;
	var nodeVar160 : u32;
	var nodeVar161 : u32;
	var nodeVar162 : u32;
	var nodeVar163 : u32;
	var nodeVar164 : u32;
	var nodeVar165 : u32;
	var nodeVar166 : u32;
	var nodeVar167 : u32;
	var nodeVar168 : u32;
	var nodeVar169 : u32;
	var nodeVar170 : u32;
	var nodeVar171 : u32;
	var nodeVar172 : u32;
	var nodeVar173 : u32;
	var nodeVar174 : u32;
	var nodeVar175 : u32;
	var nodeVar176 : u32;
	var nodeVar177 : u32;
	var nodeVar178 : u32;
	var nodeVar179 : u32;
	var nodeVar180 : u32;
	var nodeVar181 : u32;
	var nodeVar182 : u32;
	var nodeVar183 : u32;
	var nodeVar184 : u32;
	var nodeVar185 : u32;
	var nodeVar186 : u32;
	var nodeVar187 : u32;
	var nodeVar188 : u32;
	var nodeVar189 : u32;
	var nodeVar190 : u32;
	var nodeVar191 : u32;
	var nodeVar192 : u32;
	var nodeVar193 : u32;
	var nodeVar194 : u32;
	var nodeVar195 : u32;
	var nodeVar196 : u32;
	var nodeVar197 : u32;
	var nodeVar198 : u32;
	var nodeVar199 : u32;
	var nodeVar200 : u32;
	var nodeVar201 : u32;
	var nodeVar202 : u32;
	var nodeVar203 : u32;
	var nodeVar204 : u32;
	var nodeVar205 : u32;
	var nodeVar206 : u32;
	var nodeVar207 : u32;
	var nodeVar208 : u32;
	var nodeVar209 : u32;
	var nodeVar210 : u32;
	var nodeVar211 : u32;
	var nodeVar212 : u32;
	var nodeVar213 : u32;
	var nodeVar214 : u32;
	var nodeVar215 : u32;
	var nodeVar216 : u32;
	var nodeVar217 : u32;
	var nodeVar218 : u32;
	var nodeVar219 : u32;
	var nodeVar220 : u32;
	var nodeVar221 : u32;
	var nodeVar222 : u32;
	var nodeVar223 : u32;
	var nodeVar224 : u32;
	var nodeVar225 : u32;
	var nodeVar226 : u32;
	var nodeVar227 : u32;
	var nodeVar228 : u32;
	var nodeVar229 : u32;
	var nodeVar230 : u32;
	var nodeVar231 : u32;
	var nodeVar232 : u32;
	var nodeVar233 : u32;
	var nodeVar234 : u32;
	var nodeVar235 : u32;
	var nodeVar236 : u32;
	var nodeVar237 : u32;
	var nodeVar238 : u32;
	var nodeVar239 : u32;
	var nodeVar240 : u32;
	var nodeVar241 : u32;
	var nodeVar242 : u32;
	var nodeVar243 : u32;
	var nodeVar244 : u32;
	var nodeVar245 : u32;
	var nodeVar246 : u32;
	var nodeVar247 : u32;
	var nodeVar248 : u32;
	var nodeVar249 : u32;
	var nodeVar250 : u32;
	var nodeVar251 : u32;
	var nodeVar252 : u32;
	var nodeVar253 : u32;
	var nodeVar254 : u32;
	var nodeVar255 : u32;
	var nodeVar256 : u32;
	var nodeVar257 : u32;
	var nodeVar258 : u32;
	var nodeVar259 : u32;
	var nodeVar260 : u32;
	var nodeVar261 : u32;
	var nodeVar262 : u32;
	var nodeVar263 : u32;
	var nodeVar264 : u32;
	var nodeVar265 : u32;
	var nodeVar266 : u32;
	var nodeVar267 : u32;
	var nodeVar268 : u32;
	var nodeVar269 : u32;
	var nodeVar270 : u32;
	var nodeVar271 : u32;
	var nodeVar272 : u32;
	var nodeVar273 : u32;
	var nodeVar274 : u32;
	var nodeVar275 : u32;
	var nodeVar276 : u32;
	var nodeVar277 : u32;
	var nodeVar278 : u32;
	var nodeVar279 : u32;
	var nodeVar280 : u32;
	var nodeVar281 : u32;
	var nodeVar282 : u32;
	var nodeVar283 : u32;
	var nodeVar284 : u32;
	var nodeVar285 : u32;
	var nodeVar286 : u32;
	var nodeVar287 : u32;
	var nodeVar288 : u32;
	var nodeVar289 : u32;
	var nodeVar290 : u32;
	var nodeVar291 : u32;
	var nodeVar292 : u32;
	var nodeVar293 : u32;
	var nodeVar294 : u32;
	var nodeVar295 : u32;
	var nodeVar296 : u32;
	var nodeVar297 : u32;
	var nodeVar298 : u32;
	var nodeVar299 : u32;
	var nodeVar300 : u32;
	var nodeVar301 : u32;
	var nodeVar302 : u32;
	var nodeVar303 : u32;
	var nodeVar304 : u32;
	var nodeVar305 : u32;
	var nodeVar306 : u32;
	var nodeVar307 : u32;
	var nodeVar308 : u32;
	var nodeVar309 : u32;
	var nodeVar310 : u32;
	var nodeVar311 : u32;
	var nodeVar312 : u32;
	var nodeVar313 : u32;
	var nodeVar314 : u32;
	var nodeVar315 : u32;
	var nodeVar316 : u32;
	var nodeVar317 : u32;
	var nodeVar318 : u32;
	var nodeVar319 : u32;
	var nodeVar320 : u32;
	var nodeVar321 : u32;
	var nodeVar322 : u32;
	var nodeVar323 : u32;
	var nodeVar324 : u32;
	var nodeVar325 : u32;
	var nodeVar326 : u32;
	var nodeVar327 : u32;
	var nodeVar328 : u32;
	var nodeVar329 : u32;
	var nodeVar330 : u32;
	var nodeVar331 : u32;
	var nodeVar332 : u32;
	var nodeVar333 : u32;
	var nodeVar334 : u32;
	var nodeVar335 : u32;
	var nodeVar336 : u32;
	var nodeVar337 : u32;
	var nodeVar338 : u32;
	var nodeVar339 : u32;
	var nodeVar340 : u32;
	var nodeVar341 : u32;
	var nodeVar342 : u32;
	var nodeVar343 : u32;
	var nodeVar344 : u32;
	var nodeVar345 : u32;
	var nodeVar346 : u32;
	var nodeVar347 : u32;
	var nodeVar348 : u32;
	var nodeVar349 : u32;
	var nodeVar350 : u32;
	var nodeVar351 : u32;
	var nodeVar352 : u32;
	var nodeVar353 : u32;
	var nodeVar354 : u32;
	var nodeVar355 : u32;
	var nodeVar356 : u32;
	var nodeVar357 : u32;
	var nodeVar358 : u32;
	var nodeVar359 : u32;
	var nodeVar360 : u32;
	var nodeVar361 : u32;
	var nodeVar362 : u32;
	var nodeVar363 : u32;
	var nodeVar364 : u32;
	var nodeVar365 : u32;
	var nodeVar366 : u32;
	var nodeVar367 : u32;
	var nodeVar368 : u32;
	var nodeVar369 : u32;
	var nodeVar370 : u32;
	var nodeVar371 : u32;
	var nodeVar372 : u32;
	var nodeVar373 : u32;
	var nodeVar374 : u32;
	var nodeVar375 : u32;
	var nodeVar376 : u32;
	var nodeVar377 : u32;
	var nodeVar378 : u32;
	var nodeVar379 : u32;
	var nodeVar380 : u32;
	var nodeVar381 : u32;
	var nodeVar382 : u32;
	var nodeVar383 : u32;
	var nodeVar384 : u32;
	var nodeVar385 : u32;
	var nodeVar386 : u32;
	var nodeVar387 : u32;
	var nodeVar388 : u32;
	var nodeVar389 : u32;
	var nodeVar390 : u32;
	var nodeVar391 : u32;
	var nodeVar392 : u32;
	var nodeVar393 : u32;
	var nodeVar394 : u32;
	var nodeVar395 : u32;
	var nodeVar396 : u32;
	var nodeVar397 : u32;
	var nodeVar398 : u32;
	var nodeVar399 : u32;
	var nodeVar400 : u32;
	var nodeVar401 : u32;
	var nodeVar402 : u32;
	var nodeVar403 : u32;
	var nodeVar404 : u32;
	var nodeVar405 : u32;
	var nodeVar406 : u32;
	var nodeVar407 : u32;
	var nodeVar408 : u32;
	var nodeVar409 : u32;
	var nodeVar410 : u32;
	var nodeVar411 : u32;
	var nodeVar412 : u32;
	var nodeVar413 : u32;
	var nodeVar414 : u32;
	var nodeVar415 : u32;
	var nodeVar416 : u32;
	var nodeVar417 : u32;
	var nodeVar418 : u32;
	var nodeVar419 : u32;
	var nodeVar420 : u32;
	var nodeVar421 : u32;
	var nodeVar422 : u32;
	var nodeVar423 : u32;
	var nodeVar424 : u32;
	var nodeVar425 : u32;
	var nodeVar426 : u32;
	var nodeVar427 : u32;
	var nodeVar428 : u32;
	var nodeVar429 : u32;
	var nodeVar430 : u32;
	var nodeVar431 : u32;
	var nodeVar432 : u32;
	var nodeVar433 : u32;
	var nodeVar434 : u32;
	var nodeVar435 : u32;
	var nodeVar436 : u32;
	var nodeVar437 : u32;
	var nodeVar438 : u32;
	var nodeVar439 : u32;
	var nodeVar440 : u32;
	var nodeVar441 : u32;
	var nodeVar442 : u32;
	var nodeVar443 : u32;
	var nodeVar444 : u32;
	var nodeVar445 : u32;
	var nodeVar446 : u32;
	var nodeVar447 : u32;
	var nodeVar448 : u32;
	var nodeVar449 : u32;
	var nodeVar450 : u32;
	var nodeVar451 : u32;
	var nodeVar452 : u32;
	var nodeVar453 : u32;
	var nodeVar454 : u32;
	var nodeVar455 : u32;
	var nodeVar456 : u32;
	var nodeVar457 : u32;
	var nodeVar458 : u32;
	var nodeVar459 : u32;
	var nodeVar460 : u32;
	var nodeVar461 : u32;
	var nodeVar462 : u32;
	var nodeVar463 : u32;
	var nodeVar464 : u32;
	var nodeVar465 : u32;
	var nodeVar466 : u32;
	var nodeVar467 : u32;
	var nodeVar468 : u32;
	var nodeVar469 : u32;
	var nodeVar470 : u32;
	var nodeVar471 : u32;
	var nodeVar472 : u32;
	var nodeVar473 : u32;
	var nodeVar474 : u32;
	var nodeVar475 : u32;
	var nodeVar476 : u32;
	var nodeVar477 : u32;
	var nodeVar478 : u32;
	var nodeVar479 : u32;
	var nodeVar480 : u32;
	var nodeVar481 : u32;
	var nodeVar482 : u32;
	var nodeVar483 : u32;
	var nodeVar484 : u32;
	var nodeVar485 : u32;
	var nodeVar486 : u32;
	var nodeVar487 : u32;
	var nodeVar488 : u32;
	var nodeVar489 : u32;
	var nodeVar490 : u32;
	var nodeVar491 : u32;
	var nodeVar492 : u32;
	var nodeVar493 : u32;
	var nodeVar494 : u32;
	var nodeVar495 : u32;
	var nodeVar496 : u32;
	var nodeVar497 : u32;
	var nodeVar498 : u32;
	var nodeVar499 : u32;
	var nodeVar500 : u32;
	var nodeVar501 : u32;
	var nodeVar502 : u32;
	var nodeVar503 : u32;
	var nodeVar504 : u32;
	var nodeVar505 : u32;
	var nodeVar506 : u32;
	var nodeVar507 : u32;
	var nodeVar508 : u32;
	var nodeVar509 : u32;
	var nodeVar510 : u32;
	var nodeVar511 : u32;
	var nodeVar512 : u32;

	// system
	instanceIndex = globalId.x
		+ globalId.y * ( 256 * numWorkgroups.x )
		+ globalId.z * ( 256 * numWorkgroups.x ) * ( 1 * numWorkgroups.y );

	// flow
	// code

	// flow -> radix_sortScatter_24
	nodeVar0 = localId.x;
	let nodeConst0 = min( nodeUniform0.value[ 0u ], nodeUniform0.value[ 1u ] );
	nodeVar1 = nodeConst0;
	nodeVar2 = nodeUniform2.value[ nodeVar0 ];
	WorkgroupArray_14069[ nodeVar0 ] = nodeVar2;
	workgroupBarrier();

	if ( ( nodeVar0 >= 1u ) ) {

		nodeVar3 = WorkgroupArray_14069[ ( nodeVar0 - 1u ) ];

	} else {

		nodeVar3 = 0u;

	}

	nodeVar4 = nodeVar3;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar4 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 2u ) ) {

		nodeVar5 = WorkgroupArray_14069[ ( nodeVar0 - 2u ) ];

	} else {

		nodeVar5 = 0u;

	}

	nodeVar6 = nodeVar5;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar6 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 4u ) ) {

		nodeVar7 = WorkgroupArray_14069[ ( nodeVar0 - 4u ) ];

	} else {

		nodeVar7 = 0u;

	}

	nodeVar8 = nodeVar7;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar8 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 8u ) ) {

		nodeVar9 = WorkgroupArray_14069[ ( nodeVar0 - 8u ) ];

	} else {

		nodeVar9 = 0u;

	}

	nodeVar10 = nodeVar9;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar10 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 16u ) ) {

		nodeVar11 = WorkgroupArray_14069[ ( nodeVar0 - 16u ) ];

	} else {

		nodeVar11 = 0u;

	}

	nodeVar12 = nodeVar11;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar12 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 32u ) ) {

		nodeVar13 = WorkgroupArray_14069[ ( nodeVar0 - 32u ) ];

	} else {

		nodeVar13 = 0u;

	}

	nodeVar14 = nodeVar13;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar14 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 64u ) ) {

		nodeVar15 = WorkgroupArray_14069[ ( nodeVar0 - 64u ) ];

	} else {

		nodeVar15 = 0u;

	}

	nodeVar16 = nodeVar15;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar16 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 128u ) ) {

		nodeVar17 = WorkgroupArray_14069[ ( nodeVar0 - 128u ) ];

	} else {

		nodeVar17 = 0u;

	}

	nodeVar18 = nodeVar17;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar18 );
	workgroupBarrier();
	nodeVar19 = WorkgroupArray_14069[ nodeVar0 ];
	nodeVar20 = WorkgroupArray_14069[ 255u ];
	workgroupBarrier();
	WorkgroupArray_14071[ nodeVar0 ] = ( nodeVar19 - nodeVar2 );
	nodeVar21 = ( workgroupId.x * 2048u );

	if ( ( ( nodeVar1 - nodeVar21 ) < 2048u ) ) {

		nodeVar22 = ( nodeVar1 - nodeVar21 );

	} else {

		nodeVar22 = 2048u;

	}

	nodeVar23 = nodeVar22;
	nodeVar24 = ( nodeVar0 * 8u );
	nodeVar25 = ( nodeVar24 + 0u );
	let nodeConst1 = ( nodeVar21 + nodeVar25 );

	if ( ( nodeConst1 < nodeVar1 ) ) {

		nodeVar26 = ( ( nodeUniform3.value[ nodeConst1 ] >> 24u ) & 255u );

	} else {

		nodeVar26 = 255u;

	}

	WorkgroupArray_14068[ nodeVar25 ] = ( ( nodeVar26 << 12u ) | nodeVar25 );
	nodeVar27 = ( nodeVar24 + 1u );
	let nodeConst2 = ( nodeVar21 + nodeVar27 );

	if ( ( nodeConst2 < nodeVar1 ) ) {

		nodeVar28 = ( ( nodeUniform3.value[ nodeConst2 ] >> 24u ) & 255u );

	} else {

		nodeVar28 = 255u;

	}

	WorkgroupArray_14068[ nodeVar27 ] = ( ( nodeVar28 << 12u ) | nodeVar27 );
	nodeVar29 = ( nodeVar24 + 2u );
	let nodeConst3 = ( nodeVar21 + nodeVar29 );

	if ( ( nodeConst3 < nodeVar1 ) ) {

		nodeVar30 = ( ( nodeUniform3.value[ nodeConst3 ] >> 24u ) & 255u );

	} else {

		nodeVar30 = 255u;

	}

	WorkgroupArray_14068[ nodeVar29 ] = ( ( nodeVar30 << 12u ) | nodeVar29 );
	nodeVar31 = ( nodeVar24 + 3u );
	let nodeConst4 = ( nodeVar21 + nodeVar31 );

	if ( ( nodeConst4 < nodeVar1 ) ) {

		nodeVar32 = ( ( nodeUniform3.value[ nodeConst4 ] >> 24u ) & 255u );

	} else {

		nodeVar32 = 255u;

	}

	WorkgroupArray_14068[ nodeVar31 ] = ( ( nodeVar32 << 12u ) | nodeVar31 );
	nodeVar33 = ( nodeVar24 + 4u );
	let nodeConst5 = ( nodeVar21 + nodeVar33 );

	if ( ( nodeConst5 < nodeVar1 ) ) {

		nodeVar34 = ( ( nodeUniform3.value[ nodeConst5 ] >> 24u ) & 255u );

	} else {

		nodeVar34 = 255u;

	}

	WorkgroupArray_14068[ nodeVar33 ] = ( ( nodeVar34 << 12u ) | nodeVar33 );
	nodeVar35 = ( nodeVar24 + 5u );
	let nodeConst6 = ( nodeVar21 + nodeVar35 );

	if ( ( nodeConst6 < nodeVar1 ) ) {

		nodeVar36 = ( ( nodeUniform3.value[ nodeConst6 ] >> 24u ) & 255u );

	} else {

		nodeVar36 = 255u;

	}

	WorkgroupArray_14068[ nodeVar35 ] = ( ( nodeVar36 << 12u ) | nodeVar35 );
	nodeVar37 = ( nodeVar24 + 6u );
	let nodeConst7 = ( nodeVar21 + nodeVar37 );

	if ( ( nodeConst7 < nodeVar1 ) ) {

		nodeVar38 = ( ( nodeUniform3.value[ nodeConst7 ] >> 24u ) & 255u );

	} else {

		nodeVar38 = 255u;

	}

	WorkgroupArray_14068[ nodeVar37 ] = ( ( nodeVar38 << 12u ) | nodeVar37 );
	nodeVar39 = ( nodeVar24 + 7u );
	let nodeConst8 = ( nodeVar21 + nodeVar39 );

	if ( ( nodeConst8 < nodeVar1 ) ) {

		nodeVar40 = ( ( nodeUniform3.value[ nodeConst8 ] >> 24u ) & 255u );

	} else {

		nodeVar40 = 255u;

	}

	WorkgroupArray_14068[ nodeVar39 ] = ( ( nodeVar40 << 12u ) | nodeVar39 );
	workgroupBarrier();
	nodeVar41 = 0u;
	nodeVar42 = WorkgroupArray_14068[ ( nodeVar24 + 0u ) ];
	nodeVar43 = ( ( nodeVar42 >> 12u ) & 1u );
	nodeVar41 = ( nodeVar41 + nodeVar43 );
	nodeVar44 = WorkgroupArray_14068[ ( nodeVar24 + 1u ) ];
	nodeVar45 = ( ( nodeVar44 >> 12u ) & 1u );
	nodeVar41 = ( nodeVar41 + nodeVar45 );
	nodeVar46 = WorkgroupArray_14068[ ( nodeVar24 + 2u ) ];
	nodeVar47 = ( ( nodeVar46 >> 12u ) & 1u );
	nodeVar41 = ( nodeVar41 + nodeVar47 );
	nodeVar48 = WorkgroupArray_14068[ ( nodeVar24 + 3u ) ];
	nodeVar49 = ( ( nodeVar48 >> 12u ) & 1u );
	nodeVar41 = ( nodeVar41 + nodeVar49 );
	nodeVar50 = WorkgroupArray_14068[ ( nodeVar24 + 4u ) ];
	nodeVar51 = ( ( nodeVar50 >> 12u ) & 1u );
	nodeVar41 = ( nodeVar41 + nodeVar51 );
	nodeVar52 = WorkgroupArray_14068[ ( nodeVar24 + 5u ) ];
	nodeVar53 = ( ( nodeVar52 >> 12u ) & 1u );
	nodeVar41 = ( nodeVar41 + nodeVar53 );
	nodeVar54 = WorkgroupArray_14068[ ( nodeVar24 + 6u ) ];
	nodeVar55 = ( ( nodeVar54 >> 12u ) & 1u );
	nodeVar41 = ( nodeVar41 + nodeVar55 );
	nodeVar56 = WorkgroupArray_14068[ ( nodeVar24 + 7u ) ];
	nodeVar57 = ( ( nodeVar56 >> 12u ) & 1u );
	nodeVar41 = ( nodeVar41 + nodeVar57 );
	WorkgroupArray_14069[ nodeVar0 ] = nodeVar41;
	workgroupBarrier();

	if ( ( nodeVar0 >= 1u ) ) {

		nodeVar58 = WorkgroupArray_14069[ ( nodeVar0 - 1u ) ];

	} else {

		nodeVar58 = 0u;

	}

	nodeVar59 = nodeVar58;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar59 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 2u ) ) {

		nodeVar60 = WorkgroupArray_14069[ ( nodeVar0 - 2u ) ];

	} else {

		nodeVar60 = 0u;

	}

	nodeVar61 = nodeVar60;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar61 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 4u ) ) {

		nodeVar62 = WorkgroupArray_14069[ ( nodeVar0 - 4u ) ];

	} else {

		nodeVar62 = 0u;

	}

	nodeVar63 = nodeVar62;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar63 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 8u ) ) {

		nodeVar64 = WorkgroupArray_14069[ ( nodeVar0 - 8u ) ];

	} else {

		nodeVar64 = 0u;

	}

	nodeVar65 = nodeVar64;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar65 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 16u ) ) {

		nodeVar66 = WorkgroupArray_14069[ ( nodeVar0 - 16u ) ];

	} else {

		nodeVar66 = 0u;

	}

	nodeVar67 = nodeVar66;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar67 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 32u ) ) {

		nodeVar68 = WorkgroupArray_14069[ ( nodeVar0 - 32u ) ];

	} else {

		nodeVar68 = 0u;

	}

	nodeVar69 = nodeVar68;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar69 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 64u ) ) {

		nodeVar70 = WorkgroupArray_14069[ ( nodeVar0 - 64u ) ];

	} else {

		nodeVar70 = 0u;

	}

	nodeVar71 = nodeVar70;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar71 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 128u ) ) {

		nodeVar72 = WorkgroupArray_14069[ ( nodeVar0 - 128u ) ];

	} else {

		nodeVar72 = 0u;

	}

	nodeVar73 = nodeVar72;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar73 );
	workgroupBarrier();
	nodeVar74 = WorkgroupArray_14069[ nodeVar0 ];
	nodeVar75 = WorkgroupArray_14069[ 255u ];
	workgroupBarrier();
	nodeVar76 = ( 2048u - nodeVar75 );
	nodeVar77 = ( nodeVar74 - nodeVar41 );

	if ( ( nodeVar43 == 1u ) ) {

		nodeVar78 = ( nodeVar76 + nodeVar77 );

	} else {

		nodeVar78 = ( ( nodeVar24 + 0u ) - nodeVar77 );

	}

	nodeVar79 = nodeVar78;
	WorkgroupArray_14068[ nodeVar79 ] = nodeVar42;
	nodeVar77 = ( nodeVar77 + nodeVar43 );

	if ( ( nodeVar45 == 1u ) ) {

		nodeVar80 = ( nodeVar76 + nodeVar77 );

	} else {

		nodeVar80 = ( ( nodeVar24 + 1u ) - nodeVar77 );

	}

	nodeVar81 = nodeVar80;
	WorkgroupArray_14068[ nodeVar81 ] = nodeVar44;
	nodeVar77 = ( nodeVar77 + nodeVar45 );

	if ( ( nodeVar47 == 1u ) ) {

		nodeVar82 = ( nodeVar76 + nodeVar77 );

	} else {

		nodeVar82 = ( ( nodeVar24 + 2u ) - nodeVar77 );

	}

	nodeVar83 = nodeVar82;
	WorkgroupArray_14068[ nodeVar83 ] = nodeVar46;
	nodeVar77 = ( nodeVar77 + nodeVar47 );

	if ( ( nodeVar49 == 1u ) ) {

		nodeVar84 = ( nodeVar76 + nodeVar77 );

	} else {

		nodeVar84 = ( ( nodeVar24 + 3u ) - nodeVar77 );

	}

	nodeVar85 = nodeVar84;
	WorkgroupArray_14068[ nodeVar85 ] = nodeVar48;
	nodeVar77 = ( nodeVar77 + nodeVar49 );

	if ( ( nodeVar51 == 1u ) ) {

		nodeVar86 = ( nodeVar76 + nodeVar77 );

	} else {

		nodeVar86 = ( ( nodeVar24 + 4u ) - nodeVar77 );

	}

	nodeVar87 = nodeVar86;
	WorkgroupArray_14068[ nodeVar87 ] = nodeVar50;
	nodeVar77 = ( nodeVar77 + nodeVar51 );

	if ( ( nodeVar53 == 1u ) ) {

		nodeVar88 = ( nodeVar76 + nodeVar77 );

	} else {

		nodeVar88 = ( ( nodeVar24 + 5u ) - nodeVar77 );

	}

	nodeVar89 = nodeVar88;
	WorkgroupArray_14068[ nodeVar89 ] = nodeVar52;
	nodeVar77 = ( nodeVar77 + nodeVar53 );

	if ( ( nodeVar55 == 1u ) ) {

		nodeVar90 = ( nodeVar76 + nodeVar77 );

	} else {

		nodeVar90 = ( ( nodeVar24 + 6u ) - nodeVar77 );

	}

	nodeVar91 = nodeVar90;
	WorkgroupArray_14068[ nodeVar91 ] = nodeVar54;
	nodeVar77 = ( nodeVar77 + nodeVar55 );

	if ( ( nodeVar57 == 1u ) ) {

		nodeVar92 = ( nodeVar76 + nodeVar77 );

	} else {

		nodeVar92 = ( ( nodeVar24 + 7u ) - nodeVar77 );

	}

	nodeVar93 = nodeVar92;
	WorkgroupArray_14068[ nodeVar93 ] = nodeVar56;
	nodeVar77 = ( nodeVar77 + nodeVar57 );
	workgroupBarrier();
	nodeVar94 = 0u;
	nodeVar95 = WorkgroupArray_14068[ ( nodeVar24 + 0u ) ];
	nodeVar96 = ( ( nodeVar95 >> 13u ) & 1u );
	nodeVar94 = ( nodeVar94 + nodeVar96 );
	nodeVar97 = WorkgroupArray_14068[ ( nodeVar24 + 1u ) ];
	nodeVar98 = ( ( nodeVar97 >> 13u ) & 1u );
	nodeVar94 = ( nodeVar94 + nodeVar98 );
	nodeVar99 = WorkgroupArray_14068[ ( nodeVar24 + 2u ) ];
	nodeVar100 = ( ( nodeVar99 >> 13u ) & 1u );
	nodeVar94 = ( nodeVar94 + nodeVar100 );
	nodeVar101 = WorkgroupArray_14068[ ( nodeVar24 + 3u ) ];
	nodeVar102 = ( ( nodeVar101 >> 13u ) & 1u );
	nodeVar94 = ( nodeVar94 + nodeVar102 );
	nodeVar103 = WorkgroupArray_14068[ ( nodeVar24 + 4u ) ];
	nodeVar104 = ( ( nodeVar103 >> 13u ) & 1u );
	nodeVar94 = ( nodeVar94 + nodeVar104 );
	nodeVar105 = WorkgroupArray_14068[ ( nodeVar24 + 5u ) ];
	nodeVar106 = ( ( nodeVar105 >> 13u ) & 1u );
	nodeVar94 = ( nodeVar94 + nodeVar106 );
	nodeVar107 = WorkgroupArray_14068[ ( nodeVar24 + 6u ) ];
	nodeVar108 = ( ( nodeVar107 >> 13u ) & 1u );
	nodeVar94 = ( nodeVar94 + nodeVar108 );
	nodeVar109 = WorkgroupArray_14068[ ( nodeVar24 + 7u ) ];
	nodeVar110 = ( ( nodeVar109 >> 13u ) & 1u );
	nodeVar94 = ( nodeVar94 + nodeVar110 );
	WorkgroupArray_14069[ nodeVar0 ] = nodeVar94;
	workgroupBarrier();

	if ( ( nodeVar0 >= 1u ) ) {

		nodeVar111 = WorkgroupArray_14069[ ( nodeVar0 - 1u ) ];

	} else {

		nodeVar111 = 0u;

	}

	nodeVar112 = nodeVar111;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar112 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 2u ) ) {

		nodeVar113 = WorkgroupArray_14069[ ( nodeVar0 - 2u ) ];

	} else {

		nodeVar113 = 0u;

	}

	nodeVar114 = nodeVar113;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar114 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 4u ) ) {

		nodeVar115 = WorkgroupArray_14069[ ( nodeVar0 - 4u ) ];

	} else {

		nodeVar115 = 0u;

	}

	nodeVar116 = nodeVar115;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar116 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 8u ) ) {

		nodeVar117 = WorkgroupArray_14069[ ( nodeVar0 - 8u ) ];

	} else {

		nodeVar117 = 0u;

	}

	nodeVar118 = nodeVar117;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar118 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 16u ) ) {

		nodeVar119 = WorkgroupArray_14069[ ( nodeVar0 - 16u ) ];

	} else {

		nodeVar119 = 0u;

	}

	nodeVar120 = nodeVar119;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar120 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 32u ) ) {

		nodeVar121 = WorkgroupArray_14069[ ( nodeVar0 - 32u ) ];

	} else {

		nodeVar121 = 0u;

	}

	nodeVar122 = nodeVar121;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar122 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 64u ) ) {

		nodeVar123 = WorkgroupArray_14069[ ( nodeVar0 - 64u ) ];

	} else {

		nodeVar123 = 0u;

	}

	nodeVar124 = nodeVar123;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar124 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 128u ) ) {

		nodeVar125 = WorkgroupArray_14069[ ( nodeVar0 - 128u ) ];

	} else {

		nodeVar125 = 0u;

	}

	nodeVar126 = nodeVar125;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar126 );
	workgroupBarrier();
	nodeVar127 = WorkgroupArray_14069[ nodeVar0 ];
	nodeVar128 = WorkgroupArray_14069[ 255u ];
	workgroupBarrier();
	nodeVar129 = ( 2048u - nodeVar128 );
	nodeVar130 = ( nodeVar127 - nodeVar94 );

	if ( ( nodeVar96 == 1u ) ) {

		nodeVar131 = ( nodeVar129 + nodeVar130 );

	} else {

		nodeVar131 = ( ( nodeVar24 + 0u ) - nodeVar130 );

	}

	nodeVar132 = nodeVar131;
	WorkgroupArray_14068[ nodeVar132 ] = nodeVar95;
	nodeVar130 = ( nodeVar130 + nodeVar96 );

	if ( ( nodeVar98 == 1u ) ) {

		nodeVar133 = ( nodeVar129 + nodeVar130 );

	} else {

		nodeVar133 = ( ( nodeVar24 + 1u ) - nodeVar130 );

	}

	nodeVar134 = nodeVar133;
	WorkgroupArray_14068[ nodeVar134 ] = nodeVar97;
	nodeVar130 = ( nodeVar130 + nodeVar98 );

	if ( ( nodeVar100 == 1u ) ) {

		nodeVar135 = ( nodeVar129 + nodeVar130 );

	} else {

		nodeVar135 = ( ( nodeVar24 + 2u ) - nodeVar130 );

	}

	nodeVar136 = nodeVar135;
	WorkgroupArray_14068[ nodeVar136 ] = nodeVar99;
	nodeVar130 = ( nodeVar130 + nodeVar100 );

	if ( ( nodeVar102 == 1u ) ) {

		nodeVar137 = ( nodeVar129 + nodeVar130 );

	} else {

		nodeVar137 = ( ( nodeVar24 + 3u ) - nodeVar130 );

	}

	nodeVar138 = nodeVar137;
	WorkgroupArray_14068[ nodeVar138 ] = nodeVar101;
	nodeVar130 = ( nodeVar130 + nodeVar102 );

	if ( ( nodeVar104 == 1u ) ) {

		nodeVar139 = ( nodeVar129 + nodeVar130 );

	} else {

		nodeVar139 = ( ( nodeVar24 + 4u ) - nodeVar130 );

	}

	nodeVar140 = nodeVar139;
	WorkgroupArray_14068[ nodeVar140 ] = nodeVar103;
	nodeVar130 = ( nodeVar130 + nodeVar104 );

	if ( ( nodeVar106 == 1u ) ) {

		nodeVar141 = ( nodeVar129 + nodeVar130 );

	} else {

		nodeVar141 = ( ( nodeVar24 + 5u ) - nodeVar130 );

	}

	nodeVar142 = nodeVar141;
	WorkgroupArray_14068[ nodeVar142 ] = nodeVar105;
	nodeVar130 = ( nodeVar130 + nodeVar106 );

	if ( ( nodeVar108 == 1u ) ) {

		nodeVar143 = ( nodeVar129 + nodeVar130 );

	} else {

		nodeVar143 = ( ( nodeVar24 + 6u ) - nodeVar130 );

	}

	nodeVar144 = nodeVar143;
	WorkgroupArray_14068[ nodeVar144 ] = nodeVar107;
	nodeVar130 = ( nodeVar130 + nodeVar108 );

	if ( ( nodeVar110 == 1u ) ) {

		nodeVar145 = ( nodeVar129 + nodeVar130 );

	} else {

		nodeVar145 = ( ( nodeVar24 + 7u ) - nodeVar130 );

	}

	nodeVar146 = nodeVar145;
	WorkgroupArray_14068[ nodeVar146 ] = nodeVar109;
	nodeVar130 = ( nodeVar130 + nodeVar110 );
	workgroupBarrier();
	nodeVar147 = 0u;
	nodeVar148 = WorkgroupArray_14068[ ( nodeVar24 + 0u ) ];
	nodeVar149 = ( ( nodeVar148 >> 14u ) & 1u );
	nodeVar147 = ( nodeVar147 + nodeVar149 );
	nodeVar150 = WorkgroupArray_14068[ ( nodeVar24 + 1u ) ];
	nodeVar151 = ( ( nodeVar150 >> 14u ) & 1u );
	nodeVar147 = ( nodeVar147 + nodeVar151 );
	nodeVar152 = WorkgroupArray_14068[ ( nodeVar24 + 2u ) ];
	nodeVar153 = ( ( nodeVar152 >> 14u ) & 1u );
	nodeVar147 = ( nodeVar147 + nodeVar153 );
	nodeVar154 = WorkgroupArray_14068[ ( nodeVar24 + 3u ) ];
	nodeVar155 = ( ( nodeVar154 >> 14u ) & 1u );
	nodeVar147 = ( nodeVar147 + nodeVar155 );
	nodeVar156 = WorkgroupArray_14068[ ( nodeVar24 + 4u ) ];
	nodeVar157 = ( ( nodeVar156 >> 14u ) & 1u );
	nodeVar147 = ( nodeVar147 + nodeVar157 );
	nodeVar158 = WorkgroupArray_14068[ ( nodeVar24 + 5u ) ];
	nodeVar159 = ( ( nodeVar158 >> 14u ) & 1u );
	nodeVar147 = ( nodeVar147 + nodeVar159 );
	nodeVar160 = WorkgroupArray_14068[ ( nodeVar24 + 6u ) ];
	nodeVar161 = ( ( nodeVar160 >> 14u ) & 1u );
	nodeVar147 = ( nodeVar147 + nodeVar161 );
	nodeVar162 = WorkgroupArray_14068[ ( nodeVar24 + 7u ) ];
	nodeVar163 = ( ( nodeVar162 >> 14u ) & 1u );
	nodeVar147 = ( nodeVar147 + nodeVar163 );
	WorkgroupArray_14069[ nodeVar0 ] = nodeVar147;
	workgroupBarrier();

	if ( ( nodeVar0 >= 1u ) ) {

		nodeVar164 = WorkgroupArray_14069[ ( nodeVar0 - 1u ) ];

	} else {

		nodeVar164 = 0u;

	}

	nodeVar165 = nodeVar164;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar165 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 2u ) ) {

		nodeVar166 = WorkgroupArray_14069[ ( nodeVar0 - 2u ) ];

	} else {

		nodeVar166 = 0u;

	}

	nodeVar167 = nodeVar166;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar167 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 4u ) ) {

		nodeVar168 = WorkgroupArray_14069[ ( nodeVar0 - 4u ) ];

	} else {

		nodeVar168 = 0u;

	}

	nodeVar169 = nodeVar168;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar169 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 8u ) ) {

		nodeVar170 = WorkgroupArray_14069[ ( nodeVar0 - 8u ) ];

	} else {

		nodeVar170 = 0u;

	}

	nodeVar171 = nodeVar170;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar171 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 16u ) ) {

		nodeVar172 = WorkgroupArray_14069[ ( nodeVar0 - 16u ) ];

	} else {

		nodeVar172 = 0u;

	}

	nodeVar173 = nodeVar172;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar173 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 32u ) ) {

		nodeVar174 = WorkgroupArray_14069[ ( nodeVar0 - 32u ) ];

	} else {

		nodeVar174 = 0u;

	}

	nodeVar175 = nodeVar174;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar175 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 64u ) ) {

		nodeVar176 = WorkgroupArray_14069[ ( nodeVar0 - 64u ) ];

	} else {

		nodeVar176 = 0u;

	}

	nodeVar177 = nodeVar176;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar177 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 128u ) ) {

		nodeVar178 = WorkgroupArray_14069[ ( nodeVar0 - 128u ) ];

	} else {

		nodeVar178 = 0u;

	}

	nodeVar179 = nodeVar178;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar179 );
	workgroupBarrier();
	nodeVar180 = WorkgroupArray_14069[ nodeVar0 ];
	nodeVar181 = WorkgroupArray_14069[ 255u ];
	workgroupBarrier();
	nodeVar182 = ( 2048u - nodeVar181 );
	nodeVar183 = ( nodeVar180 - nodeVar147 );

	if ( ( nodeVar149 == 1u ) ) {

		nodeVar184 = ( nodeVar182 + nodeVar183 );

	} else {

		nodeVar184 = ( ( nodeVar24 + 0u ) - nodeVar183 );

	}

	nodeVar185 = nodeVar184;
	WorkgroupArray_14068[ nodeVar185 ] = nodeVar148;
	nodeVar183 = ( nodeVar183 + nodeVar149 );

	if ( ( nodeVar151 == 1u ) ) {

		nodeVar186 = ( nodeVar182 + nodeVar183 );

	} else {

		nodeVar186 = ( ( nodeVar24 + 1u ) - nodeVar183 );

	}

	nodeVar187 = nodeVar186;
	WorkgroupArray_14068[ nodeVar187 ] = nodeVar150;
	nodeVar183 = ( nodeVar183 + nodeVar151 );

	if ( ( nodeVar153 == 1u ) ) {

		nodeVar188 = ( nodeVar182 + nodeVar183 );

	} else {

		nodeVar188 = ( ( nodeVar24 + 2u ) - nodeVar183 );

	}

	nodeVar189 = nodeVar188;
	WorkgroupArray_14068[ nodeVar189 ] = nodeVar152;
	nodeVar183 = ( nodeVar183 + nodeVar153 );

	if ( ( nodeVar155 == 1u ) ) {

		nodeVar190 = ( nodeVar182 + nodeVar183 );

	} else {

		nodeVar190 = ( ( nodeVar24 + 3u ) - nodeVar183 );

	}

	nodeVar191 = nodeVar190;
	WorkgroupArray_14068[ nodeVar191 ] = nodeVar154;
	nodeVar183 = ( nodeVar183 + nodeVar155 );

	if ( ( nodeVar157 == 1u ) ) {

		nodeVar192 = ( nodeVar182 + nodeVar183 );

	} else {

		nodeVar192 = ( ( nodeVar24 + 4u ) - nodeVar183 );

	}

	nodeVar193 = nodeVar192;
	WorkgroupArray_14068[ nodeVar193 ] = nodeVar156;
	nodeVar183 = ( nodeVar183 + nodeVar157 );

	if ( ( nodeVar159 == 1u ) ) {

		nodeVar194 = ( nodeVar182 + nodeVar183 );

	} else {

		nodeVar194 = ( ( nodeVar24 + 5u ) - nodeVar183 );

	}

	nodeVar195 = nodeVar194;
	WorkgroupArray_14068[ nodeVar195 ] = nodeVar158;
	nodeVar183 = ( nodeVar183 + nodeVar159 );

	if ( ( nodeVar161 == 1u ) ) {

		nodeVar196 = ( nodeVar182 + nodeVar183 );

	} else {

		nodeVar196 = ( ( nodeVar24 + 6u ) - nodeVar183 );

	}

	nodeVar197 = nodeVar196;
	WorkgroupArray_14068[ nodeVar197 ] = nodeVar160;
	nodeVar183 = ( nodeVar183 + nodeVar161 );

	if ( ( nodeVar163 == 1u ) ) {

		nodeVar198 = ( nodeVar182 + nodeVar183 );

	} else {

		nodeVar198 = ( ( nodeVar24 + 7u ) - nodeVar183 );

	}

	nodeVar199 = nodeVar198;
	WorkgroupArray_14068[ nodeVar199 ] = nodeVar162;
	nodeVar183 = ( nodeVar183 + nodeVar163 );
	workgroupBarrier();
	nodeVar200 = 0u;
	nodeVar201 = WorkgroupArray_14068[ ( nodeVar24 + 0u ) ];
	nodeVar202 = ( ( nodeVar201 >> 15u ) & 1u );
	nodeVar200 = ( nodeVar200 + nodeVar202 );
	nodeVar203 = WorkgroupArray_14068[ ( nodeVar24 + 1u ) ];
	nodeVar204 = ( ( nodeVar203 >> 15u ) & 1u );
	nodeVar200 = ( nodeVar200 + nodeVar204 );
	nodeVar205 = WorkgroupArray_14068[ ( nodeVar24 + 2u ) ];
	nodeVar206 = ( ( nodeVar205 >> 15u ) & 1u );
	nodeVar200 = ( nodeVar200 + nodeVar206 );
	nodeVar207 = WorkgroupArray_14068[ ( nodeVar24 + 3u ) ];
	nodeVar208 = ( ( nodeVar207 >> 15u ) & 1u );
	nodeVar200 = ( nodeVar200 + nodeVar208 );
	nodeVar209 = WorkgroupArray_14068[ ( nodeVar24 + 4u ) ];
	nodeVar210 = ( ( nodeVar209 >> 15u ) & 1u );
	nodeVar200 = ( nodeVar200 + nodeVar210 );
	nodeVar211 = WorkgroupArray_14068[ ( nodeVar24 + 5u ) ];
	nodeVar212 = ( ( nodeVar211 >> 15u ) & 1u );
	nodeVar200 = ( nodeVar200 + nodeVar212 );
	nodeVar213 = WorkgroupArray_14068[ ( nodeVar24 + 6u ) ];
	nodeVar214 = ( ( nodeVar213 >> 15u ) & 1u );
	nodeVar200 = ( nodeVar200 + nodeVar214 );
	nodeVar215 = WorkgroupArray_14068[ ( nodeVar24 + 7u ) ];
	nodeVar216 = ( ( nodeVar215 >> 15u ) & 1u );
	nodeVar200 = ( nodeVar200 + nodeVar216 );
	WorkgroupArray_14069[ nodeVar0 ] = nodeVar200;
	workgroupBarrier();

	if ( ( nodeVar0 >= 1u ) ) {

		nodeVar217 = WorkgroupArray_14069[ ( nodeVar0 - 1u ) ];

	} else {

		nodeVar217 = 0u;

	}

	nodeVar218 = nodeVar217;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar218 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 2u ) ) {

		nodeVar219 = WorkgroupArray_14069[ ( nodeVar0 - 2u ) ];

	} else {

		nodeVar219 = 0u;

	}

	nodeVar220 = nodeVar219;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar220 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 4u ) ) {

		nodeVar221 = WorkgroupArray_14069[ ( nodeVar0 - 4u ) ];

	} else {

		nodeVar221 = 0u;

	}

	nodeVar222 = nodeVar221;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar222 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 8u ) ) {

		nodeVar223 = WorkgroupArray_14069[ ( nodeVar0 - 8u ) ];

	} else {

		nodeVar223 = 0u;

	}

	nodeVar224 = nodeVar223;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar224 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 16u ) ) {

		nodeVar225 = WorkgroupArray_14069[ ( nodeVar0 - 16u ) ];

	} else {

		nodeVar225 = 0u;

	}

	nodeVar226 = nodeVar225;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar226 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 32u ) ) {

		nodeVar227 = WorkgroupArray_14069[ ( nodeVar0 - 32u ) ];

	} else {

		nodeVar227 = 0u;

	}

	nodeVar228 = nodeVar227;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar228 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 64u ) ) {

		nodeVar229 = WorkgroupArray_14069[ ( nodeVar0 - 64u ) ];

	} else {

		nodeVar229 = 0u;

	}

	nodeVar230 = nodeVar229;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar230 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 128u ) ) {

		nodeVar231 = WorkgroupArray_14069[ ( nodeVar0 - 128u ) ];

	} else {

		nodeVar231 = 0u;

	}

	nodeVar232 = nodeVar231;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar232 );
	workgroupBarrier();
	nodeVar233 = WorkgroupArray_14069[ nodeVar0 ];
	nodeVar234 = WorkgroupArray_14069[ 255u ];
	workgroupBarrier();
	nodeVar235 = ( 2048u - nodeVar234 );
	nodeVar236 = ( nodeVar233 - nodeVar200 );

	if ( ( nodeVar202 == 1u ) ) {

		nodeVar237 = ( nodeVar235 + nodeVar236 );

	} else {

		nodeVar237 = ( ( nodeVar24 + 0u ) - nodeVar236 );

	}

	nodeVar238 = nodeVar237;
	WorkgroupArray_14068[ nodeVar238 ] = nodeVar201;
	nodeVar236 = ( nodeVar236 + nodeVar202 );

	if ( ( nodeVar204 == 1u ) ) {

		nodeVar239 = ( nodeVar235 + nodeVar236 );

	} else {

		nodeVar239 = ( ( nodeVar24 + 1u ) - nodeVar236 );

	}

	nodeVar240 = nodeVar239;
	WorkgroupArray_14068[ nodeVar240 ] = nodeVar203;
	nodeVar236 = ( nodeVar236 + nodeVar204 );

	if ( ( nodeVar206 == 1u ) ) {

		nodeVar241 = ( nodeVar235 + nodeVar236 );

	} else {

		nodeVar241 = ( ( nodeVar24 + 2u ) - nodeVar236 );

	}

	nodeVar242 = nodeVar241;
	WorkgroupArray_14068[ nodeVar242 ] = nodeVar205;
	nodeVar236 = ( nodeVar236 + nodeVar206 );

	if ( ( nodeVar208 == 1u ) ) {

		nodeVar243 = ( nodeVar235 + nodeVar236 );

	} else {

		nodeVar243 = ( ( nodeVar24 + 3u ) - nodeVar236 );

	}

	nodeVar244 = nodeVar243;
	WorkgroupArray_14068[ nodeVar244 ] = nodeVar207;
	nodeVar236 = ( nodeVar236 + nodeVar208 );

	if ( ( nodeVar210 == 1u ) ) {

		nodeVar245 = ( nodeVar235 + nodeVar236 );

	} else {

		nodeVar245 = ( ( nodeVar24 + 4u ) - nodeVar236 );

	}

	nodeVar246 = nodeVar245;
	WorkgroupArray_14068[ nodeVar246 ] = nodeVar209;
	nodeVar236 = ( nodeVar236 + nodeVar210 );

	if ( ( nodeVar212 == 1u ) ) {

		nodeVar247 = ( nodeVar235 + nodeVar236 );

	} else {

		nodeVar247 = ( ( nodeVar24 + 5u ) - nodeVar236 );

	}

	nodeVar248 = nodeVar247;
	WorkgroupArray_14068[ nodeVar248 ] = nodeVar211;
	nodeVar236 = ( nodeVar236 + nodeVar212 );

	if ( ( nodeVar214 == 1u ) ) {

		nodeVar249 = ( nodeVar235 + nodeVar236 );

	} else {

		nodeVar249 = ( ( nodeVar24 + 6u ) - nodeVar236 );

	}

	nodeVar250 = nodeVar249;
	WorkgroupArray_14068[ nodeVar250 ] = nodeVar213;
	nodeVar236 = ( nodeVar236 + nodeVar214 );

	if ( ( nodeVar216 == 1u ) ) {

		nodeVar251 = ( nodeVar235 + nodeVar236 );

	} else {

		nodeVar251 = ( ( nodeVar24 + 7u ) - nodeVar236 );

	}

	nodeVar252 = nodeVar251;
	WorkgroupArray_14068[ nodeVar252 ] = nodeVar215;
	nodeVar236 = ( nodeVar236 + nodeVar216 );
	workgroupBarrier();
	nodeVar253 = 0u;
	nodeVar254 = WorkgroupArray_14068[ ( nodeVar24 + 0u ) ];
	nodeVar255 = ( ( nodeVar254 >> 16u ) & 1u );
	nodeVar253 = ( nodeVar253 + nodeVar255 );
	nodeVar256 = WorkgroupArray_14068[ ( nodeVar24 + 1u ) ];
	nodeVar257 = ( ( nodeVar256 >> 16u ) & 1u );
	nodeVar253 = ( nodeVar253 + nodeVar257 );
	nodeVar258 = WorkgroupArray_14068[ ( nodeVar24 + 2u ) ];
	nodeVar259 = ( ( nodeVar258 >> 16u ) & 1u );
	nodeVar253 = ( nodeVar253 + nodeVar259 );
	nodeVar260 = WorkgroupArray_14068[ ( nodeVar24 + 3u ) ];
	nodeVar261 = ( ( nodeVar260 >> 16u ) & 1u );
	nodeVar253 = ( nodeVar253 + nodeVar261 );
	nodeVar262 = WorkgroupArray_14068[ ( nodeVar24 + 4u ) ];
	nodeVar263 = ( ( nodeVar262 >> 16u ) & 1u );
	nodeVar253 = ( nodeVar253 + nodeVar263 );
	nodeVar264 = WorkgroupArray_14068[ ( nodeVar24 + 5u ) ];
	nodeVar265 = ( ( nodeVar264 >> 16u ) & 1u );
	nodeVar253 = ( nodeVar253 + nodeVar265 );
	nodeVar266 = WorkgroupArray_14068[ ( nodeVar24 + 6u ) ];
	nodeVar267 = ( ( nodeVar266 >> 16u ) & 1u );
	nodeVar253 = ( nodeVar253 + nodeVar267 );
	nodeVar268 = WorkgroupArray_14068[ ( nodeVar24 + 7u ) ];
	nodeVar269 = ( ( nodeVar268 >> 16u ) & 1u );
	nodeVar253 = ( nodeVar253 + nodeVar269 );
	WorkgroupArray_14069[ nodeVar0 ] = nodeVar253;
	workgroupBarrier();

	if ( ( nodeVar0 >= 1u ) ) {

		nodeVar270 = WorkgroupArray_14069[ ( nodeVar0 - 1u ) ];

	} else {

		nodeVar270 = 0u;

	}

	nodeVar271 = nodeVar270;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar271 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 2u ) ) {

		nodeVar272 = WorkgroupArray_14069[ ( nodeVar0 - 2u ) ];

	} else {

		nodeVar272 = 0u;

	}

	nodeVar273 = nodeVar272;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar273 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 4u ) ) {

		nodeVar274 = WorkgroupArray_14069[ ( nodeVar0 - 4u ) ];

	} else {

		nodeVar274 = 0u;

	}

	nodeVar275 = nodeVar274;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar275 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 8u ) ) {

		nodeVar276 = WorkgroupArray_14069[ ( nodeVar0 - 8u ) ];

	} else {

		nodeVar276 = 0u;

	}

	nodeVar277 = nodeVar276;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar277 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 16u ) ) {

		nodeVar278 = WorkgroupArray_14069[ ( nodeVar0 - 16u ) ];

	} else {

		nodeVar278 = 0u;

	}

	nodeVar279 = nodeVar278;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar279 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 32u ) ) {

		nodeVar280 = WorkgroupArray_14069[ ( nodeVar0 - 32u ) ];

	} else {

		nodeVar280 = 0u;

	}

	nodeVar281 = nodeVar280;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar281 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 64u ) ) {

		nodeVar282 = WorkgroupArray_14069[ ( nodeVar0 - 64u ) ];

	} else {

		nodeVar282 = 0u;

	}

	nodeVar283 = nodeVar282;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar283 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 128u ) ) {

		nodeVar284 = WorkgroupArray_14069[ ( nodeVar0 - 128u ) ];

	} else {

		nodeVar284 = 0u;

	}

	nodeVar285 = nodeVar284;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar285 );
	workgroupBarrier();
	nodeVar286 = WorkgroupArray_14069[ nodeVar0 ];
	nodeVar287 = WorkgroupArray_14069[ 255u ];
	workgroupBarrier();
	nodeVar288 = ( 2048u - nodeVar287 );
	nodeVar289 = ( nodeVar286 - nodeVar253 );

	if ( ( nodeVar255 == 1u ) ) {

		nodeVar290 = ( nodeVar288 + nodeVar289 );

	} else {

		nodeVar290 = ( ( nodeVar24 + 0u ) - nodeVar289 );

	}

	nodeVar291 = nodeVar290;
	WorkgroupArray_14068[ nodeVar291 ] = nodeVar254;
	nodeVar289 = ( nodeVar289 + nodeVar255 );

	if ( ( nodeVar257 == 1u ) ) {

		nodeVar292 = ( nodeVar288 + nodeVar289 );

	} else {

		nodeVar292 = ( ( nodeVar24 + 1u ) - nodeVar289 );

	}

	nodeVar293 = nodeVar292;
	WorkgroupArray_14068[ nodeVar293 ] = nodeVar256;
	nodeVar289 = ( nodeVar289 + nodeVar257 );

	if ( ( nodeVar259 == 1u ) ) {

		nodeVar294 = ( nodeVar288 + nodeVar289 );

	} else {

		nodeVar294 = ( ( nodeVar24 + 2u ) - nodeVar289 );

	}

	nodeVar295 = nodeVar294;
	WorkgroupArray_14068[ nodeVar295 ] = nodeVar258;
	nodeVar289 = ( nodeVar289 + nodeVar259 );

	if ( ( nodeVar261 == 1u ) ) {

		nodeVar296 = ( nodeVar288 + nodeVar289 );

	} else {

		nodeVar296 = ( ( nodeVar24 + 3u ) - nodeVar289 );

	}

	nodeVar297 = nodeVar296;
	WorkgroupArray_14068[ nodeVar297 ] = nodeVar260;
	nodeVar289 = ( nodeVar289 + nodeVar261 );

	if ( ( nodeVar263 == 1u ) ) {

		nodeVar298 = ( nodeVar288 + nodeVar289 );

	} else {

		nodeVar298 = ( ( nodeVar24 + 4u ) - nodeVar289 );

	}

	nodeVar299 = nodeVar298;
	WorkgroupArray_14068[ nodeVar299 ] = nodeVar262;
	nodeVar289 = ( nodeVar289 + nodeVar263 );

	if ( ( nodeVar265 == 1u ) ) {

		nodeVar300 = ( nodeVar288 + nodeVar289 );

	} else {

		nodeVar300 = ( ( nodeVar24 + 5u ) - nodeVar289 );

	}

	nodeVar301 = nodeVar300;
	WorkgroupArray_14068[ nodeVar301 ] = nodeVar264;
	nodeVar289 = ( nodeVar289 + nodeVar265 );

	if ( ( nodeVar267 == 1u ) ) {

		nodeVar302 = ( nodeVar288 + nodeVar289 );

	} else {

		nodeVar302 = ( ( nodeVar24 + 6u ) - nodeVar289 );

	}

	nodeVar303 = nodeVar302;
	WorkgroupArray_14068[ nodeVar303 ] = nodeVar266;
	nodeVar289 = ( nodeVar289 + nodeVar267 );

	if ( ( nodeVar269 == 1u ) ) {

		nodeVar304 = ( nodeVar288 + nodeVar289 );

	} else {

		nodeVar304 = ( ( nodeVar24 + 7u ) - nodeVar289 );

	}

	nodeVar305 = nodeVar304;
	WorkgroupArray_14068[ nodeVar305 ] = nodeVar268;
	nodeVar289 = ( nodeVar289 + nodeVar269 );
	workgroupBarrier();
	nodeVar306 = 0u;
	nodeVar307 = WorkgroupArray_14068[ ( nodeVar24 + 0u ) ];
	nodeVar308 = ( ( nodeVar307 >> 17u ) & 1u );
	nodeVar306 = ( nodeVar306 + nodeVar308 );
	nodeVar309 = WorkgroupArray_14068[ ( nodeVar24 + 1u ) ];
	nodeVar310 = ( ( nodeVar309 >> 17u ) & 1u );
	nodeVar306 = ( nodeVar306 + nodeVar310 );
	nodeVar311 = WorkgroupArray_14068[ ( nodeVar24 + 2u ) ];
	nodeVar312 = ( ( nodeVar311 >> 17u ) & 1u );
	nodeVar306 = ( nodeVar306 + nodeVar312 );
	nodeVar313 = WorkgroupArray_14068[ ( nodeVar24 + 3u ) ];
	nodeVar314 = ( ( nodeVar313 >> 17u ) & 1u );
	nodeVar306 = ( nodeVar306 + nodeVar314 );
	nodeVar315 = WorkgroupArray_14068[ ( nodeVar24 + 4u ) ];
	nodeVar316 = ( ( nodeVar315 >> 17u ) & 1u );
	nodeVar306 = ( nodeVar306 + nodeVar316 );
	nodeVar317 = WorkgroupArray_14068[ ( nodeVar24 + 5u ) ];
	nodeVar318 = ( ( nodeVar317 >> 17u ) & 1u );
	nodeVar306 = ( nodeVar306 + nodeVar318 );
	nodeVar319 = WorkgroupArray_14068[ ( nodeVar24 + 6u ) ];
	nodeVar320 = ( ( nodeVar319 >> 17u ) & 1u );
	nodeVar306 = ( nodeVar306 + nodeVar320 );
	nodeVar321 = WorkgroupArray_14068[ ( nodeVar24 + 7u ) ];
	nodeVar322 = ( ( nodeVar321 >> 17u ) & 1u );
	nodeVar306 = ( nodeVar306 + nodeVar322 );
	WorkgroupArray_14069[ nodeVar0 ] = nodeVar306;
	workgroupBarrier();

	if ( ( nodeVar0 >= 1u ) ) {

		nodeVar323 = WorkgroupArray_14069[ ( nodeVar0 - 1u ) ];

	} else {

		nodeVar323 = 0u;

	}

	nodeVar324 = nodeVar323;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar324 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 2u ) ) {

		nodeVar325 = WorkgroupArray_14069[ ( nodeVar0 - 2u ) ];

	} else {

		nodeVar325 = 0u;

	}

	nodeVar326 = nodeVar325;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar326 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 4u ) ) {

		nodeVar327 = WorkgroupArray_14069[ ( nodeVar0 - 4u ) ];

	} else {

		nodeVar327 = 0u;

	}

	nodeVar328 = nodeVar327;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar328 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 8u ) ) {

		nodeVar329 = WorkgroupArray_14069[ ( nodeVar0 - 8u ) ];

	} else {

		nodeVar329 = 0u;

	}

	nodeVar330 = nodeVar329;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar330 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 16u ) ) {

		nodeVar331 = WorkgroupArray_14069[ ( nodeVar0 - 16u ) ];

	} else {

		nodeVar331 = 0u;

	}

	nodeVar332 = nodeVar331;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar332 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 32u ) ) {

		nodeVar333 = WorkgroupArray_14069[ ( nodeVar0 - 32u ) ];

	} else {

		nodeVar333 = 0u;

	}

	nodeVar334 = nodeVar333;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar334 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 64u ) ) {

		nodeVar335 = WorkgroupArray_14069[ ( nodeVar0 - 64u ) ];

	} else {

		nodeVar335 = 0u;

	}

	nodeVar336 = nodeVar335;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar336 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 128u ) ) {

		nodeVar337 = WorkgroupArray_14069[ ( nodeVar0 - 128u ) ];

	} else {

		nodeVar337 = 0u;

	}

	nodeVar338 = nodeVar337;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar338 );
	workgroupBarrier();
	nodeVar339 = WorkgroupArray_14069[ nodeVar0 ];
	nodeVar340 = WorkgroupArray_14069[ 255u ];
	workgroupBarrier();
	nodeVar341 = ( 2048u - nodeVar340 );
	nodeVar342 = ( nodeVar339 - nodeVar306 );

	if ( ( nodeVar308 == 1u ) ) {

		nodeVar343 = ( nodeVar341 + nodeVar342 );

	} else {

		nodeVar343 = ( ( nodeVar24 + 0u ) - nodeVar342 );

	}

	nodeVar344 = nodeVar343;
	WorkgroupArray_14068[ nodeVar344 ] = nodeVar307;
	nodeVar342 = ( nodeVar342 + nodeVar308 );

	if ( ( nodeVar310 == 1u ) ) {

		nodeVar345 = ( nodeVar341 + nodeVar342 );

	} else {

		nodeVar345 = ( ( nodeVar24 + 1u ) - nodeVar342 );

	}

	nodeVar346 = nodeVar345;
	WorkgroupArray_14068[ nodeVar346 ] = nodeVar309;
	nodeVar342 = ( nodeVar342 + nodeVar310 );

	if ( ( nodeVar312 == 1u ) ) {

		nodeVar347 = ( nodeVar341 + nodeVar342 );

	} else {

		nodeVar347 = ( ( nodeVar24 + 2u ) - nodeVar342 );

	}

	nodeVar348 = nodeVar347;
	WorkgroupArray_14068[ nodeVar348 ] = nodeVar311;
	nodeVar342 = ( nodeVar342 + nodeVar312 );

	if ( ( nodeVar314 == 1u ) ) {

		nodeVar349 = ( nodeVar341 + nodeVar342 );

	} else {

		nodeVar349 = ( ( nodeVar24 + 3u ) - nodeVar342 );

	}

	nodeVar350 = nodeVar349;
	WorkgroupArray_14068[ nodeVar350 ] = nodeVar313;
	nodeVar342 = ( nodeVar342 + nodeVar314 );

	if ( ( nodeVar316 == 1u ) ) {

		nodeVar351 = ( nodeVar341 + nodeVar342 );

	} else {

		nodeVar351 = ( ( nodeVar24 + 4u ) - nodeVar342 );

	}

	nodeVar352 = nodeVar351;
	WorkgroupArray_14068[ nodeVar352 ] = nodeVar315;
	nodeVar342 = ( nodeVar342 + nodeVar316 );

	if ( ( nodeVar318 == 1u ) ) {

		nodeVar353 = ( nodeVar341 + nodeVar342 );

	} else {

		nodeVar353 = ( ( nodeVar24 + 5u ) - nodeVar342 );

	}

	nodeVar354 = nodeVar353;
	WorkgroupArray_14068[ nodeVar354 ] = nodeVar317;
	nodeVar342 = ( nodeVar342 + nodeVar318 );

	if ( ( nodeVar320 == 1u ) ) {

		nodeVar355 = ( nodeVar341 + nodeVar342 );

	} else {

		nodeVar355 = ( ( nodeVar24 + 6u ) - nodeVar342 );

	}

	nodeVar356 = nodeVar355;
	WorkgroupArray_14068[ nodeVar356 ] = nodeVar319;
	nodeVar342 = ( nodeVar342 + nodeVar320 );

	if ( ( nodeVar322 == 1u ) ) {

		nodeVar357 = ( nodeVar341 + nodeVar342 );

	} else {

		nodeVar357 = ( ( nodeVar24 + 7u ) - nodeVar342 );

	}

	nodeVar358 = nodeVar357;
	WorkgroupArray_14068[ nodeVar358 ] = nodeVar321;
	nodeVar342 = ( nodeVar342 + nodeVar322 );
	workgroupBarrier();
	nodeVar359 = 0u;
	nodeVar360 = WorkgroupArray_14068[ ( nodeVar24 + 0u ) ];
	nodeVar361 = ( ( nodeVar360 >> 18u ) & 1u );
	nodeVar359 = ( nodeVar359 + nodeVar361 );
	nodeVar362 = WorkgroupArray_14068[ ( nodeVar24 + 1u ) ];
	nodeVar363 = ( ( nodeVar362 >> 18u ) & 1u );
	nodeVar359 = ( nodeVar359 + nodeVar363 );
	nodeVar364 = WorkgroupArray_14068[ ( nodeVar24 + 2u ) ];
	nodeVar365 = ( ( nodeVar364 >> 18u ) & 1u );
	nodeVar359 = ( nodeVar359 + nodeVar365 );
	nodeVar366 = WorkgroupArray_14068[ ( nodeVar24 + 3u ) ];
	nodeVar367 = ( ( nodeVar366 >> 18u ) & 1u );
	nodeVar359 = ( nodeVar359 + nodeVar367 );
	nodeVar368 = WorkgroupArray_14068[ ( nodeVar24 + 4u ) ];
	nodeVar369 = ( ( nodeVar368 >> 18u ) & 1u );
	nodeVar359 = ( nodeVar359 + nodeVar369 );
	nodeVar370 = WorkgroupArray_14068[ ( nodeVar24 + 5u ) ];
	nodeVar371 = ( ( nodeVar370 >> 18u ) & 1u );
	nodeVar359 = ( nodeVar359 + nodeVar371 );
	nodeVar372 = WorkgroupArray_14068[ ( nodeVar24 + 6u ) ];
	nodeVar373 = ( ( nodeVar372 >> 18u ) & 1u );
	nodeVar359 = ( nodeVar359 + nodeVar373 );
	nodeVar374 = WorkgroupArray_14068[ ( nodeVar24 + 7u ) ];
	nodeVar375 = ( ( nodeVar374 >> 18u ) & 1u );
	nodeVar359 = ( nodeVar359 + nodeVar375 );
	WorkgroupArray_14069[ nodeVar0 ] = nodeVar359;
	workgroupBarrier();

	if ( ( nodeVar0 >= 1u ) ) {

		nodeVar376 = WorkgroupArray_14069[ ( nodeVar0 - 1u ) ];

	} else {

		nodeVar376 = 0u;

	}

	nodeVar377 = nodeVar376;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar377 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 2u ) ) {

		nodeVar378 = WorkgroupArray_14069[ ( nodeVar0 - 2u ) ];

	} else {

		nodeVar378 = 0u;

	}

	nodeVar379 = nodeVar378;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar379 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 4u ) ) {

		nodeVar380 = WorkgroupArray_14069[ ( nodeVar0 - 4u ) ];

	} else {

		nodeVar380 = 0u;

	}

	nodeVar381 = nodeVar380;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar381 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 8u ) ) {

		nodeVar382 = WorkgroupArray_14069[ ( nodeVar0 - 8u ) ];

	} else {

		nodeVar382 = 0u;

	}

	nodeVar383 = nodeVar382;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar383 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 16u ) ) {

		nodeVar384 = WorkgroupArray_14069[ ( nodeVar0 - 16u ) ];

	} else {

		nodeVar384 = 0u;

	}

	nodeVar385 = nodeVar384;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar385 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 32u ) ) {

		nodeVar386 = WorkgroupArray_14069[ ( nodeVar0 - 32u ) ];

	} else {

		nodeVar386 = 0u;

	}

	nodeVar387 = nodeVar386;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar387 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 64u ) ) {

		nodeVar388 = WorkgroupArray_14069[ ( nodeVar0 - 64u ) ];

	} else {

		nodeVar388 = 0u;

	}

	nodeVar389 = nodeVar388;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar389 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 128u ) ) {

		nodeVar390 = WorkgroupArray_14069[ ( nodeVar0 - 128u ) ];

	} else {

		nodeVar390 = 0u;

	}

	nodeVar391 = nodeVar390;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar391 );
	workgroupBarrier();
	nodeVar392 = WorkgroupArray_14069[ nodeVar0 ];
	nodeVar393 = WorkgroupArray_14069[ 255u ];
	workgroupBarrier();
	nodeVar394 = ( 2048u - nodeVar393 );
	nodeVar395 = ( nodeVar392 - nodeVar359 );

	if ( ( nodeVar361 == 1u ) ) {

		nodeVar396 = ( nodeVar394 + nodeVar395 );

	} else {

		nodeVar396 = ( ( nodeVar24 + 0u ) - nodeVar395 );

	}

	nodeVar397 = nodeVar396;
	WorkgroupArray_14068[ nodeVar397 ] = nodeVar360;
	nodeVar395 = ( nodeVar395 + nodeVar361 );

	if ( ( nodeVar363 == 1u ) ) {

		nodeVar398 = ( nodeVar394 + nodeVar395 );

	} else {

		nodeVar398 = ( ( nodeVar24 + 1u ) - nodeVar395 );

	}

	nodeVar399 = nodeVar398;
	WorkgroupArray_14068[ nodeVar399 ] = nodeVar362;
	nodeVar395 = ( nodeVar395 + nodeVar363 );

	if ( ( nodeVar365 == 1u ) ) {

		nodeVar400 = ( nodeVar394 + nodeVar395 );

	} else {

		nodeVar400 = ( ( nodeVar24 + 2u ) - nodeVar395 );

	}

	nodeVar401 = nodeVar400;
	WorkgroupArray_14068[ nodeVar401 ] = nodeVar364;
	nodeVar395 = ( nodeVar395 + nodeVar365 );

	if ( ( nodeVar367 == 1u ) ) {

		nodeVar402 = ( nodeVar394 + nodeVar395 );

	} else {

		nodeVar402 = ( ( nodeVar24 + 3u ) - nodeVar395 );

	}

	nodeVar403 = nodeVar402;
	WorkgroupArray_14068[ nodeVar403 ] = nodeVar366;
	nodeVar395 = ( nodeVar395 + nodeVar367 );

	if ( ( nodeVar369 == 1u ) ) {

		nodeVar404 = ( nodeVar394 + nodeVar395 );

	} else {

		nodeVar404 = ( ( nodeVar24 + 4u ) - nodeVar395 );

	}

	nodeVar405 = nodeVar404;
	WorkgroupArray_14068[ nodeVar405 ] = nodeVar368;
	nodeVar395 = ( nodeVar395 + nodeVar369 );

	if ( ( nodeVar371 == 1u ) ) {

		nodeVar406 = ( nodeVar394 + nodeVar395 );

	} else {

		nodeVar406 = ( ( nodeVar24 + 5u ) - nodeVar395 );

	}

	nodeVar407 = nodeVar406;
	WorkgroupArray_14068[ nodeVar407 ] = nodeVar370;
	nodeVar395 = ( nodeVar395 + nodeVar371 );

	if ( ( nodeVar373 == 1u ) ) {

		nodeVar408 = ( nodeVar394 + nodeVar395 );

	} else {

		nodeVar408 = ( ( nodeVar24 + 6u ) - nodeVar395 );

	}

	nodeVar409 = nodeVar408;
	WorkgroupArray_14068[ nodeVar409 ] = nodeVar372;
	nodeVar395 = ( nodeVar395 + nodeVar373 );

	if ( ( nodeVar375 == 1u ) ) {

		nodeVar410 = ( nodeVar394 + nodeVar395 );

	} else {

		nodeVar410 = ( ( nodeVar24 + 7u ) - nodeVar395 );

	}

	nodeVar411 = nodeVar410;
	WorkgroupArray_14068[ nodeVar411 ] = nodeVar374;
	nodeVar395 = ( nodeVar395 + nodeVar375 );
	workgroupBarrier();
	nodeVar412 = 0u;
	nodeVar413 = WorkgroupArray_14068[ ( nodeVar24 + 0u ) ];
	nodeVar414 = ( ( nodeVar413 >> 19u ) & 1u );
	nodeVar412 = ( nodeVar412 + nodeVar414 );
	nodeVar415 = WorkgroupArray_14068[ ( nodeVar24 + 1u ) ];
	nodeVar416 = ( ( nodeVar415 >> 19u ) & 1u );
	nodeVar412 = ( nodeVar412 + nodeVar416 );
	nodeVar417 = WorkgroupArray_14068[ ( nodeVar24 + 2u ) ];
	nodeVar418 = ( ( nodeVar417 >> 19u ) & 1u );
	nodeVar412 = ( nodeVar412 + nodeVar418 );
	nodeVar419 = WorkgroupArray_14068[ ( nodeVar24 + 3u ) ];
	nodeVar420 = ( ( nodeVar419 >> 19u ) & 1u );
	nodeVar412 = ( nodeVar412 + nodeVar420 );
	nodeVar421 = WorkgroupArray_14068[ ( nodeVar24 + 4u ) ];
	nodeVar422 = ( ( nodeVar421 >> 19u ) & 1u );
	nodeVar412 = ( nodeVar412 + nodeVar422 );
	nodeVar423 = WorkgroupArray_14068[ ( nodeVar24 + 5u ) ];
	nodeVar424 = ( ( nodeVar423 >> 19u ) & 1u );
	nodeVar412 = ( nodeVar412 + nodeVar424 );
	nodeVar425 = WorkgroupArray_14068[ ( nodeVar24 + 6u ) ];
	nodeVar426 = ( ( nodeVar425 >> 19u ) & 1u );
	nodeVar412 = ( nodeVar412 + nodeVar426 );
	nodeVar427 = WorkgroupArray_14068[ ( nodeVar24 + 7u ) ];
	nodeVar428 = ( ( nodeVar427 >> 19u ) & 1u );
	nodeVar412 = ( nodeVar412 + nodeVar428 );
	WorkgroupArray_14069[ nodeVar0 ] = nodeVar412;
	workgroupBarrier();

	if ( ( nodeVar0 >= 1u ) ) {

		nodeVar429 = WorkgroupArray_14069[ ( nodeVar0 - 1u ) ];

	} else {

		nodeVar429 = 0u;

	}

	nodeVar430 = nodeVar429;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar430 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 2u ) ) {

		nodeVar431 = WorkgroupArray_14069[ ( nodeVar0 - 2u ) ];

	} else {

		nodeVar431 = 0u;

	}

	nodeVar432 = nodeVar431;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar432 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 4u ) ) {

		nodeVar433 = WorkgroupArray_14069[ ( nodeVar0 - 4u ) ];

	} else {

		nodeVar433 = 0u;

	}

	nodeVar434 = nodeVar433;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar434 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 8u ) ) {

		nodeVar435 = WorkgroupArray_14069[ ( nodeVar0 - 8u ) ];

	} else {

		nodeVar435 = 0u;

	}

	nodeVar436 = nodeVar435;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar436 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 16u ) ) {

		nodeVar437 = WorkgroupArray_14069[ ( nodeVar0 - 16u ) ];

	} else {

		nodeVar437 = 0u;

	}

	nodeVar438 = nodeVar437;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar438 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 32u ) ) {

		nodeVar439 = WorkgroupArray_14069[ ( nodeVar0 - 32u ) ];

	} else {

		nodeVar439 = 0u;

	}

	nodeVar440 = nodeVar439;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar440 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 64u ) ) {

		nodeVar441 = WorkgroupArray_14069[ ( nodeVar0 - 64u ) ];

	} else {

		nodeVar441 = 0u;

	}

	nodeVar442 = nodeVar441;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar442 );
	workgroupBarrier();

	if ( ( nodeVar0 >= 128u ) ) {

		nodeVar443 = WorkgroupArray_14069[ ( nodeVar0 - 128u ) ];

	} else {

		nodeVar443 = 0u;

	}

	nodeVar444 = nodeVar443;
	workgroupBarrier();
	WorkgroupArray_14069[ nodeVar0 ] = ( WorkgroupArray_14069[ nodeVar0 ] + nodeVar444 );
	workgroupBarrier();
	nodeVar445 = WorkgroupArray_14069[ nodeVar0 ];
	nodeVar446 = WorkgroupArray_14069[ 255u ];
	workgroupBarrier();
	nodeVar447 = ( 2048u - nodeVar446 );
	nodeVar448 = ( nodeVar445 - nodeVar412 );

	if ( ( nodeVar414 == 1u ) ) {

		nodeVar449 = ( nodeVar447 + nodeVar448 );

	} else {

		nodeVar449 = ( ( nodeVar24 + 0u ) - nodeVar448 );

	}

	nodeVar450 = nodeVar449;
	WorkgroupArray_14068[ nodeVar450 ] = nodeVar413;
	nodeVar448 = ( nodeVar448 + nodeVar414 );

	if ( ( nodeVar416 == 1u ) ) {

		nodeVar451 = ( nodeVar447 + nodeVar448 );

	} else {

		nodeVar451 = ( ( nodeVar24 + 1u ) - nodeVar448 );

	}

	nodeVar452 = nodeVar451;
	WorkgroupArray_14068[ nodeVar452 ] = nodeVar415;
	nodeVar448 = ( nodeVar448 + nodeVar416 );

	if ( ( nodeVar418 == 1u ) ) {

		nodeVar453 = ( nodeVar447 + nodeVar448 );

	} else {

		nodeVar453 = ( ( nodeVar24 + 2u ) - nodeVar448 );

	}

	nodeVar454 = nodeVar453;
	WorkgroupArray_14068[ nodeVar454 ] = nodeVar417;
	nodeVar448 = ( nodeVar448 + nodeVar418 );

	if ( ( nodeVar420 == 1u ) ) {

		nodeVar455 = ( nodeVar447 + nodeVar448 );

	} else {

		nodeVar455 = ( ( nodeVar24 + 3u ) - nodeVar448 );

	}

	nodeVar456 = nodeVar455;
	WorkgroupArray_14068[ nodeVar456 ] = nodeVar419;
	nodeVar448 = ( nodeVar448 + nodeVar420 );

	if ( ( nodeVar422 == 1u ) ) {

		nodeVar457 = ( nodeVar447 + nodeVar448 );

	} else {

		nodeVar457 = ( ( nodeVar24 + 4u ) - nodeVar448 );

	}

	nodeVar458 = nodeVar457;
	WorkgroupArray_14068[ nodeVar458 ] = nodeVar421;
	nodeVar448 = ( nodeVar448 + nodeVar422 );

	if ( ( nodeVar424 == 1u ) ) {

		nodeVar459 = ( nodeVar447 + nodeVar448 );

	} else {

		nodeVar459 = ( ( nodeVar24 + 5u ) - nodeVar448 );

	}

	nodeVar460 = nodeVar459;
	WorkgroupArray_14068[ nodeVar460 ] = nodeVar423;
	nodeVar448 = ( nodeVar448 + nodeVar424 );

	if ( ( nodeVar426 == 1u ) ) {

		nodeVar461 = ( nodeVar447 + nodeVar448 );

	} else {

		nodeVar461 = ( ( nodeVar24 + 6u ) - nodeVar448 );

	}

	nodeVar462 = nodeVar461;
	WorkgroupArray_14068[ nodeVar462 ] = nodeVar425;
	nodeVar448 = ( nodeVar448 + nodeVar426 );

	if ( ( nodeVar428 == 1u ) ) {

		nodeVar463 = ( nodeVar447 + nodeVar448 );

	} else {

		nodeVar463 = ( ( nodeVar24 + 7u ) - nodeVar448 );

	}

	nodeVar464 = nodeVar463;
	WorkgroupArray_14068[ nodeVar464 ] = nodeVar427;
	nodeVar448 = ( nodeVar448 + nodeVar428 );
	workgroupBarrier();
	let nodeConst9 = ( nodeVar24 + 0u );
	nodeVar465 = ( WorkgroupArray_14068[ nodeConst9 ] >> 12u );

	if ( ( nodeConst9 == 0u ) ) {

		nodeVar466 = ( nodeVar465 + 1u );

	} else {

		nodeVar466 = ( WorkgroupArray_14068[ ( nodeConst9 - 1u ) ] >> 12u );

	}

	if ( ( nodeVar465 != nodeVar466 ) ) {

		WorkgroupArray_14070[ nodeVar465 ] = nodeConst9;

	}

	let nodeConst10 = ( nodeVar24 + 1u );
	nodeVar467 = ( WorkgroupArray_14068[ nodeConst10 ] >> 12u );

	if ( ( nodeConst10 == 0u ) ) {

		nodeVar468 = ( nodeVar467 + 1u );

	} else {

		nodeVar468 = ( WorkgroupArray_14068[ ( nodeConst10 - 1u ) ] >> 12u );

	}

	if ( ( nodeVar467 != nodeVar468 ) ) {

		WorkgroupArray_14070[ nodeVar467 ] = nodeConst10;

	}

	let nodeConst11 = ( nodeVar24 + 2u );
	nodeVar469 = ( WorkgroupArray_14068[ nodeConst11 ] >> 12u );

	if ( ( nodeConst11 == 0u ) ) {

		nodeVar470 = ( nodeVar469 + 1u );

	} else {

		nodeVar470 = ( WorkgroupArray_14068[ ( nodeConst11 - 1u ) ] >> 12u );

	}

	if ( ( nodeVar469 != nodeVar470 ) ) {

		WorkgroupArray_14070[ nodeVar469 ] = nodeConst11;

	}

	let nodeConst12 = ( nodeVar24 + 3u );
	nodeVar471 = ( WorkgroupArray_14068[ nodeConst12 ] >> 12u );

	if ( ( nodeConst12 == 0u ) ) {

		nodeVar472 = ( nodeVar471 + 1u );

	} else {

		nodeVar472 = ( WorkgroupArray_14068[ ( nodeConst12 - 1u ) ] >> 12u );

	}

	if ( ( nodeVar471 != nodeVar472 ) ) {

		WorkgroupArray_14070[ nodeVar471 ] = nodeConst12;

	}

	let nodeConst13 = ( nodeVar24 + 4u );
	nodeVar473 = ( WorkgroupArray_14068[ nodeConst13 ] >> 12u );

	if ( ( nodeConst13 == 0u ) ) {

		nodeVar474 = ( nodeVar473 + 1u );

	} else {

		nodeVar474 = ( WorkgroupArray_14068[ ( nodeConst13 - 1u ) ] >> 12u );

	}

	if ( ( nodeVar473 != nodeVar474 ) ) {

		WorkgroupArray_14070[ nodeVar473 ] = nodeConst13;

	}

	let nodeConst14 = ( nodeVar24 + 5u );
	nodeVar475 = ( WorkgroupArray_14068[ nodeConst14 ] >> 12u );

	if ( ( nodeConst14 == 0u ) ) {

		nodeVar476 = ( nodeVar475 + 1u );

	} else {

		nodeVar476 = ( WorkgroupArray_14068[ ( nodeConst14 - 1u ) ] >> 12u );

	}

	if ( ( nodeVar475 != nodeVar476 ) ) {

		WorkgroupArray_14070[ nodeVar475 ] = nodeConst14;

	}

	let nodeConst15 = ( nodeVar24 + 6u );
	nodeVar477 = ( WorkgroupArray_14068[ nodeConst15 ] >> 12u );

	if ( ( nodeConst15 == 0u ) ) {

		nodeVar478 = ( nodeVar477 + 1u );

	} else {

		nodeVar478 = ( WorkgroupArray_14068[ ( nodeConst15 - 1u ) ] >> 12u );

	}

	if ( ( nodeVar477 != nodeVar478 ) ) {

		WorkgroupArray_14070[ nodeVar477 ] = nodeConst15;

	}

	let nodeConst16 = ( nodeVar24 + 7u );
	nodeVar479 = ( WorkgroupArray_14068[ nodeConst16 ] >> 12u );

	if ( ( nodeConst16 == 0u ) ) {

		nodeVar480 = ( nodeVar479 + 1u );

	} else {

		nodeVar480 = ( WorkgroupArray_14068[ ( nodeConst16 - 1u ) ] >> 12u );

	}

	if ( ( nodeVar479 != nodeVar480 ) ) {

		WorkgroupArray_14070[ nodeVar479 ] = nodeConst16;

	}

	workgroupBarrier();
	let nodeConst17 = ( nodeVar24 + 0u );

	if ( ( nodeConst17 < nodeVar23 ) ) {

		nodeVar481 = WorkgroupArray_14068[ nodeConst17 ];
		nodeVar482 = ( nodeVar481 >> 12u );
		nodeVar483 = ( nodeVar21 + ( nodeVar481 & 4095u ) );
		let nodeConst18 = max( ( ( nodeConst0 + 2047u ) / 2048u ), 1u );
		nodeVar484 = ( ( WorkgroupArray_14071[ nodeVar482 ] + nodeUniform4.value[ ( ( nodeVar482 * nodeConst18 ) + workgroupId.x ) ] ) + ( nodeConst17 - WorkgroupArray_14070[ nodeVar482 ] ) );
		nodeUniform5.value[ nodeVar484 ] = nodeUniform3.value[ nodeVar483 ];
		nodeUniform6.value[ nodeVar484 ] = nodeUniform7.value[ nodeVar483 ];

	}

	let nodeConst19 = ( nodeVar24 + 1u );

	if ( ( nodeConst19 < nodeVar23 ) ) {

		nodeVar485 = WorkgroupArray_14068[ nodeConst19 ];
		nodeVar486 = ( nodeVar485 >> 12u );
		nodeVar487 = ( nodeVar21 + ( nodeVar485 & 4095u ) );
		let nodeConst18 = max( ( ( nodeConst0 + 2047u ) / 2048u ), 1u );
		nodeVar488 = ( ( WorkgroupArray_14071[ nodeVar486 ] + nodeUniform4.value[ ( ( nodeVar486 * nodeConst18 ) + workgroupId.x ) ] ) + ( nodeConst19 - WorkgroupArray_14070[ nodeVar486 ] ) );
		nodeUniform5.value[ nodeVar488 ] = nodeUniform3.value[ nodeVar487 ];
		nodeUniform6.value[ nodeVar488 ] = nodeUniform7.value[ nodeVar487 ];

	}

	let nodeConst20 = ( nodeVar24 + 2u );

	if ( ( nodeConst20 < nodeVar23 ) ) {

		nodeVar489 = WorkgroupArray_14068[ nodeConst20 ];
		nodeVar490 = ( nodeVar489 >> 12u );
		nodeVar491 = ( nodeVar21 + ( nodeVar489 & 4095u ) );
		let nodeConst18 = max( ( ( nodeConst0 + 2047u ) / 2048u ), 1u );
		nodeVar492 = ( ( WorkgroupArray_14071[ nodeVar490 ] + nodeUniform4.value[ ( ( nodeVar490 * nodeConst18 ) + workgroupId.x ) ] ) + ( nodeConst20 - WorkgroupArray_14070[ nodeVar490 ] ) );
		nodeUniform5.value[ nodeVar492 ] = nodeUniform3.value[ nodeVar491 ];
		nodeUniform6.value[ nodeVar492 ] = nodeUniform7.value[ nodeVar491 ];

	}

	let nodeConst21 = ( nodeVar24 + 3u );

	if ( ( nodeConst21 < nodeVar23 ) ) {

		nodeVar493 = WorkgroupArray_14068[ nodeConst21 ];
		nodeVar494 = ( nodeVar493 >> 12u );
		nodeVar495 = ( nodeVar21 + ( nodeVar493 & 4095u ) );
		let nodeConst18 = max( ( ( nodeConst0 + 2047u ) / 2048u ), 1u );
		nodeVar496 = ( ( WorkgroupArray_14071[ nodeVar494 ] + nodeUniform4.value[ ( ( nodeVar494 * nodeConst18 ) + workgroupId.x ) ] ) + ( nodeConst21 - WorkgroupArray_14070[ nodeVar494 ] ) );
		nodeUniform5.value[ nodeVar496 ] = nodeUniform3.value[ nodeVar495 ];
		nodeUniform6.value[ nodeVar496 ] = nodeUniform7.value[ nodeVar495 ];

	}

	let nodeConst22 = ( nodeVar24 + 4u );

	if ( ( nodeConst22 < nodeVar23 ) ) {

		nodeVar497 = WorkgroupArray_14068[ nodeConst22 ];
		nodeVar498 = ( nodeVar497 >> 12u );
		nodeVar499 = ( nodeVar21 + ( nodeVar497 & 4095u ) );
		let nodeConst18 = max( ( ( nodeConst0 + 2047u ) / 2048u ), 1u );
		nodeVar500 = ( ( WorkgroupArray_14071[ nodeVar498 ] + nodeUniform4.value[ ( ( nodeVar498 * nodeConst18 ) + workgroupId.x ) ] ) + ( nodeConst22 - WorkgroupArray_14070[ nodeVar498 ] ) );
		nodeUniform5.value[ nodeVar500 ] = nodeUniform3.value[ nodeVar499 ];
		nodeUniform6.value[ nodeVar500 ] = nodeUniform7.value[ nodeVar499 ];

	}

	let nodeConst23 = ( nodeVar24 + 5u );

	if ( ( nodeConst23 < nodeVar23 ) ) {

		nodeVar501 = WorkgroupArray_14068[ nodeConst23 ];
		nodeVar502 = ( nodeVar501 >> 12u );
		nodeVar503 = ( nodeVar21 + ( nodeVar501 & 4095u ) );
		let nodeConst18 = max( ( ( nodeConst0 + 2047u ) / 2048u ), 1u );
		nodeVar504 = ( ( WorkgroupArray_14071[ nodeVar502 ] + nodeUniform4.value[ ( ( nodeVar502 * nodeConst18 ) + workgroupId.x ) ] ) + ( nodeConst23 - WorkgroupArray_14070[ nodeVar502 ] ) );
		nodeUniform5.value[ nodeVar504 ] = nodeUniform3.value[ nodeVar503 ];
		nodeUniform6.value[ nodeVar504 ] = nodeUniform7.value[ nodeVar503 ];

	}

	let nodeConst24 = ( nodeVar24 + 6u );

	if ( ( nodeConst24 < nodeVar23 ) ) {

		nodeVar505 = WorkgroupArray_14068[ nodeConst24 ];
		nodeVar506 = ( nodeVar505 >> 12u );
		nodeVar507 = ( nodeVar21 + ( nodeVar505 & 4095u ) );
		let nodeConst18 = max( ( ( nodeConst0 + 2047u ) / 2048u ), 1u );
		nodeVar508 = ( ( WorkgroupArray_14071[ nodeVar506 ] + nodeUniform4.value[ ( ( nodeVar506 * nodeConst18 ) + workgroupId.x ) ] ) + ( nodeConst24 - WorkgroupArray_14070[ nodeVar506 ] ) );
		nodeUniform5.value[ nodeVar508 ] = nodeUniform3.value[ nodeVar507 ];
		nodeUniform6.value[ nodeVar508 ] = nodeUniform7.value[ nodeVar507 ];

	}

	let nodeConst25 = ( nodeVar24 + 7u );

	if ( ( nodeConst25 < nodeVar23 ) ) {

		nodeVar509 = WorkgroupArray_14068[ nodeConst25 ];
		nodeVar510 = ( nodeVar509 >> 12u );
		nodeVar511 = ( nodeVar21 + ( nodeVar509 & 4095u ) );
		let nodeConst18 = max( ( ( nodeConst0 + 2047u ) / 2048u ), 1u );
		nodeVar512 = ( ( WorkgroupArray_14071[ nodeVar510 ] + nodeUniform4.value[ ( ( nodeVar510 * nodeConst18 ) + workgroupId.x ) ] ) + ( nodeConst25 - WorkgroupArray_14070[ nodeVar510 ] ) );
		nodeUniform5.value[ nodeVar512 ] = nodeUniform3.value[ nodeVar511 ];
		nodeUniform6.value[ nodeVar512 ] = nodeUniform7.value[ nodeVar511 ];

	}

}

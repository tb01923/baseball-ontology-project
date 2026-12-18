"""Build the baseball ontology and metric graph from one specification.

    python build_baseball.py

Writes baseball_ontology.ttl and baseball_graph.json next to this script. Both come from the spec below,
so they always agree. Layers:

  bronze  entities (player, team, ballpark, game, half-inning) and events (plate appearance, pitch):
          one record each, linked by relationships; dimensions are paths along those relationships
  silver  counts: COUNT of an event's records that match a filter (for example outcome = 'SINGLE')
  gold    base measures (weighted, signed sums) and rates (ratios and sums of ratios), through OPS

Example data comes from baseball_generator.js; there is no back end. Run sync_data_files.py afterwards.
"""
import json
import pathlib

HERE = pathlib.Path(__file__).resolve().parent

# ============================================================================= bronze: reference values
OUTCOMES = [
    # code, individual, label, count id (None = not needed through OPS), is_at_bat, is_hit, bases, on_base_for_obp, in_obp_denominator
    ('SINGLE', 'bb:Single', 'Single', 'singles', True, True, 1, True, True),
    ('DOUBLE', 'bb:Double', 'Double', 'doubles', True, True, 2, True, True),
    ('TRIPLE', 'bb:Triple', 'Triple', 'triples', True, True, 3, True, True),
    ('HOME_RUN', 'bb:HomeRun', 'Home run', 'home_runs', True, True, 4, True, True),
    ('STRIKEOUT', 'bb:Strikeout', 'Strikeout', 'strikeouts', True, False, 0, False, True),
    ('BATTED_OUT', 'bb:BattedBallOut', 'Batted-ball out', 'batted_ball_outs', True, False, 0, False, True),
    ('REACHED_ON_ERROR', 'bb:ReachedOnError', 'Reached on error', 'reached_on_error', True, False, 0, False, True),
    ('FIELDERS_CHOICE', 'bb:FieldersChoice', "Fielder's choice", 'fielders_choice', True, False, 0, False, True),
    ('WALK', 'bb:UnintentionalWalk', 'Unintentional walk', 'unintentional_walks', False, False, 0, True, True),
    ('INTENTIONAL_WALK', 'bb:IntentionalWalk', 'Intentional walk', 'intentional_walks', False, False, 0, True, True),
    ('HIT_BY_PITCH', 'bb:HitByPitch', 'Hit by pitch', 'hit_by_pitch', False, False, 0, True, True),
    ('SAC_FLY', 'bb:SacrificeFly', 'Sacrifice fly', 'sacrifice_flies', False, False, 0, False, True),
    ('SAC_BUNT', 'bb:SacrificeBunt', 'Sacrifice bunt', None, False, False, 0, False, False),
    ('CATCHER_INTERFERENCE', 'bb:CatcherInterference', 'Catcher interference', None, False, False, 0, False, False),
]
PITCH_RESULTS = [
    ('BALL', 'bb:Ball', 'Ball'), ('CALLED_STRIKE', 'bb:CalledStrike', 'Called strike'),
    ('SWINGING_STRIKE', 'bb:SwingingStrike', 'Swinging strike'), ('FOUL', 'bb:Foul', 'Foul'), ('FOUL_TIP', 'bb:FoulTip', 'Foul tip'),
    ('IN_PLAY', 'bb:InPlay', 'In play'), ('HIT_BY_PITCH', 'bb:HitByPitchResult', 'Hit by pitch'),
    ('AUTOMATIC_BALL', 'bb:AutomaticBall', 'Automatic ball'), ('AUTOMATIC_STRIKE', 'bb:AutomaticStrike', 'Automatic strike'),
]


def A(name, type_, values=None, nullable=False, note=None, ref=None):
    a = {'name': name, 'type': type_}
    if values is not None:
        a['values'] = values
    if nullable:
        a['nullable'] = True
    if ref:
        a['ref'] = ref
    if note:
        a['note'] = note
    return a


# ============================================================================= bronze: entities and events
ENTITIES = [
    ('player', 'bb:Player', 'Player', 'One person. Hitter and pitcher are roles taken in events, not kinds of person.',
     [A('full_name', 'string'), A('bats', 'enum', ['L', 'R', 'S']), A('throws', 'enum', ['L', 'R'])]),
    ('team', 'bb:Team', 'Team', None, [A('name', 'string')]),
    ('ballpark', 'bb:Ballpark', 'Ballpark', None, [A('name', 'string'), A('city', 'string')]),
    ('game', 'bb:Game', 'Game', None,
     [A('game_date', 'date'), A('season', 'integer'), A('game_type', 'enum', ['REGULAR_SEASON', 'POSTSEASON'])]),
    ('half_inning', 'bb:HalfInning', 'Half-inning', "One team's turn at bat in one inning.",
     [A('inning', 'integer'), A('is_top', 'boolean', note='Top half: the away team bats.')]),
]
EVENTS = [
    ('plate_appearance', 'bb:PlateAppearance', 'Plate appearance', 'one record per plate appearance',
     'One batter\'s turn. Ends in at most one outcome: none when the third out is made on the bases first.',
     [A('outcome', 'enum', [o[0] for o in OUTCOMES], nullable=True, ref='bb:OutcomeType',
        note='Code of a bb:OutcomeType individual; null when the plate appearance did not finish.'),
      A('bat_side', 'enum', ['L', 'R']), A('pitch_hand', 'enum', ['L', 'R']),
      A('outs_before', 'integer'), A('pa_number_in_game', 'integer')],
     [('bb:Dim_Time', 'in_half_inning.in_game.game_date'), ('bb:Dim_Season', 'in_half_inning.in_game.season'),
      ('bb:Dim_Batter', 'batter'), ('bb:Dim_Pitcher', 'pitcher_of_record'),
      ('bb:Dim_BatSide', 'bat_side'), ('bb:Dim_PitchHand', 'pitch_hand'),
      ('bb:Dim_BattingTeam', 'in_half_inning.batting_team'), ('bb:Dim_FieldingTeam', 'in_half_inning.fielding_team'),
      ('bb:Dim_Ballpark', 'in_half_inning.in_game.played_at'), ('bb:Dim_TopBottom', 'in_half_inning.is_top')]),
    ('pitch', 'bb:Pitch', 'Pitch', 'one record per pitch (none for an intentional walk)', None,
     [A('pitch_number', 'integer'), A('balls_before', 'integer'), A('strikes_before', 'integer'),
      A('result', 'enum', [r[0] for r in PITCH_RESULTS], ref='bb:PitchResult')],
     [('bb:Dim_Time', 'in_plate_appearance.in_half_inning.in_game.game_date'),
      ('bb:Dim_Season', 'in_plate_appearance.in_half_inning.in_game.season'),
      ('bb:Dim_Batter', 'batter_faced'), ('bb:Dim_Pitcher', 'thrown_by'),
      ('bb:Dim_Ballpark', 'in_plate_appearance.in_half_inning.in_game.played_at')]),
]
RELATIONSHIPS = [  # from, name, ontology property, to
    ('game', 'played_at', 'bb:playedAt', 'ballpark'),
    ('game', 'home_team', 'bb:homeTeam', 'team'),
    ('game', 'away_team', 'bb:awayTeam', 'team'),
    ('half_inning', 'in_game', 'bb:inGame', 'game'),
    ('half_inning', 'batting_team', 'bb:battingTeam', 'team'),
    ('half_inning', 'fielding_team', 'bb:fieldingTeam', 'team'),
    ('plate_appearance', 'in_half_inning', 'bb:inHalfInning', 'half_inning'),
    ('plate_appearance', 'batter', 'bb:batter', 'player'),
    ('plate_appearance', 'pitcher_of_record', 'bb:pitcherOfRecord', 'player'),
    ('pitch', 'in_plate_appearance', 'bb:inPlateAppearance', 'plate_appearance'),
    ('pitch', 'thrown_by', 'bb:thrownBy', 'player'),
    ('pitch', 'batter_faced', 'bb:batterFaced', 'player'),
]
REL_NOTES = {
    'batter': 'The batter charged with the outcome; a pinch hitter taking over with two strikes can leave a strikeout charged to the original batter.',
    'pitcher_of_record': 'The pitcher charged with the outcome; it can differ from who threw the last pitch after a mid-plate-appearance change.',
}
DIMENSIONS = {
    'bb:Dim_Time': 'Game date', 'bb:Dim_Season': 'Season', 'bb:Dim_Batter': 'Batter', 'bb:Dim_Pitcher': 'Pitcher',
    'bb:Dim_BatSide': 'Bat side', 'bb:Dim_PitchHand': 'Pitcher hand', 'bb:Dim_BattingTeam': 'Batting team',
    'bb:Dim_FieldingTeam': 'Fielding team', 'bb:Dim_Ballpark': 'Ballpark', 'bb:Dim_TopBottom': 'Top or bottom of inning',
}

# ============================================================================= silver and gold
COUNT_LABELS = {'singles': 'Singles', 'doubles': 'Doubles', 'triples': 'Triples', 'home_runs': 'Home runs',
                'strikeouts': 'Strikeouts', 'batted_ball_outs': 'Batted-ball outs', 'reached_on_error': 'Reached on error',
                'fielders_choice': "Fielder's choices", 'unintentional_walks': 'Unintentional walks',
                'intentional_walks': 'Intentional walks', 'hit_by_pitch': 'Hit by pitch', 'sacrifice_flies': 'Sacrifice flies'}
COUNT_NOTES = {
    'batted_ball_outs': 'Outs on balls in play, including double and triple plays.',
    'reached_on_error': 'An at-bat without a hit: lowers AVG, OBP and SLG even though the batter reached.',
    'fielders_choice': 'An at-bat without a hit.',
    'strikeouts': 'Includes strikeouts where the batter reached on a dropped third strike.',
}
BASE = [
    ('hits', 'bb:Hits', 'Hits', '1B + 2B + 3B + HR',
     [('singles', 1, None), ('doubles', 1, None), ('triples', 1, None), ('home_runs', 1, None)]),
    ('at_bats', 'bb:AtBats', 'At-bats', 'H + K + batted-ball outs + ROE + FC',
     [('hits', 1, None), ('strikeouts', 1, None), ('batted_ball_outs', 1, None), ('reached_on_error', 1, None), ('fielders_choice', 1, None)]),
    ('walks', 'bb:Walks', 'Walks', 'uBB + IBB', [('unintentional_walks', 1, None), ('intentional_walks', 1, None)]),
    ('times_on_base', 'bb:TimesOnBase', 'Times on base', 'H + BB + HBP',
     [('hits', 1, None), ('walks', 1, None), ('hit_by_pitch', 1, None)]),
    ('obp_denominator', 'bb:OBPDenominator', 'OBP denominator', 'AB + BB + HBP + SF',
     [('at_bats', 1, None), ('walks', 1, None), ('hit_by_pitch', 1, None), ('sacrifice_flies', 1, None)]),
    ('total_bases', 'bb:TotalBases', 'Total bases', '1B + 2 x 2B + 3 x 3B + 4 x HR',
     [('singles', 1, None), ('doubles', 1, 2), ('triples', 1, 3), ('home_runs', 1, 4)]),
]
RATIOS = [
    ('batting_average', 'bb:BattingAverage', 'Batting average (AVG)', 'RATIO', 'hits / at_bats',
     [('hits', 'numerator'), ('at_bats', 'denominator')], None),
    ('on_base_percentage', 'bb:OnBasePercentage', 'On-base percentage (OBP)', 'RATIO', 'times_on_base / obp_denominator',
     [('times_on_base', 'numerator'), ('obp_denominator', 'denominator')], None),
    ('slugging_percentage', 'bb:SluggingPercentage', 'Slugging percentage (SLG)', 'RATIO', 'total_bases / at_bats',
     [('total_bases', 'numerator'), ('at_bats', 'denominator')], None),
    ('ops', 'bb:OPS', 'On-base plus slugging (OPS)', 'SUM', 'on_base_percentage + slugging_percentage',
     [('on_base_percentage', 1), ('slugging_percentage', 1)],
     'Adds two ratios with different denominators, so it is a convention rather than a rate of anything.'),
]


def camel(name):
    head, *rest = name.split('_')
    return head + ''.join(w.capitalize() for w in rest)


# ============================================================================= graph JSON
def build_graph():
    nodes, edges = [], []
    for id_, iri, label, note, attrs in ENTITIES:
        n = dict(id=id_, iri=iri, label=label, kind='entity', attributes=attrs, ontology_status='existing')
        if note:
            n['note'] = note
        nodes.append(n)
    for id_, iri, label, grain, note, attrs, dims in EVENTS:
        n = dict(id=id_, iri=iri, label=label, kind='event', grain=grain, attributes=attrs,
                 dimensions=[{'iri': d, 'path': p} for d, p in dims], ontology_status='existing')
        if note:
            n['note'] = note
        nodes.append(n)
    for frm, name, iri, to in RELATIONSHIPS:
        e = {'from': frm, 'to': to, 'relationship': name, 'iri': iri}
        if name in REL_NOTES:
            e['note'] = REL_NOTES[name]
        edges.append(e)
    for code, individual, label, cid, *_ in OUTCOMES:
        if not cid:
            continue
        n = dict(id=cid, iri='bb:' + ''.join(w.capitalize() for w in cid.split('_')) + 'Count', label=COUNT_LABELS[cid],
                 kind='count', operator='COUNT', of='plate_appearance', where={'outcome': code}, unit='count',
                 ontology_status='existing')
        if cid in COUNT_NOTES:
            n['note'] = COUNT_NOTES[cid]
        nodes.append(n)
        edges.append({'from': 'plate_appearance', 'to': cid, 'aggregation': 'count'})
    for id_, iri, label, formula, inputs in BASE:
        nodes.append(dict(id=id_, iri=iri, label=label, kind='base_measure', operator='SUM', unit='count',
                          formula=formula, ontology_status='existing'))
        for frm, sign, weight in inputs:
            e = {'from': frm, 'to': id_, 'sign': sign}
            if weight is not None:
                e['weight'] = weight
            edges.append(e)
    for id_, iri, label, op, formula, inputs, note in RATIOS:
        n = dict(id=id_, iri=iri, label=label, kind='derived_ratio', operator=op, unit='rate', formula=formula,
                 ontology_status='existing')
        if note:
            n['note'] = note
        nodes.append(n)
        for frm, x in inputs:
            edges.append({'from': frm, 'to': id_, 'role': x} if isinstance(x, str) else {'from': frm, 'to': id_, 'sign': x})
    return {
        'description': 'Baseball metric graph from bronze records to OPS, generated by build_baseball.py from the same '
                       'specification as baseball_ontology.ttl.',
        'title': 'Baseball metric graph (through OPS)',
        'graph_id': 'baseball_metric_layer', 'version': '3.0.0',
        'ontology': 'https://example.com/ontology/baseball',
        'conventions': {
            'layers': 'bronze: entity and event records; silver: counts of event records; gold: base measures and rates',
            'relationship_edges': 'from a record to the record it refers to (a plate appearance to its batter). They carry '
                                  'no numbers; dimensions are paths along them.',
            'aggregation_edges': 'from an event to a count of its records; the count node gives the filter',
            'SUM': 'parent = sum(sign x weight x child); weight defaults to 1',
            'RATIO': 'parent = numerator / denominator',
            'dimensions': 'Declared on events as paths from the event record. A count can be sliced by its event\'s dimensions; '
                          'a metric by the dimensions shared by all the events under it. Compute these, do not store them.',
        },
        'dimension_labels': DIMENSIONS,
        'nodes': nodes, 'edges': edges,
    }


# ============================================================================= ontology TTL
def lit(s):
    return json.dumps(s, ensure_ascii=False)


XSD = {'string': 'xsd:string', 'integer': 'xsd:integer', 'decimal': 'xsd:decimal', 'boolean': 'xsd:boolean',
       'date': 'xsd:date', 'enum': 'xsd:string'}


def build_ttl(graph):
    o = ['''@prefix bb:   <https://example.com/ontology/baseball#> .
@prefix owl:  <http://www.w3.org/2002/07/owl#> .
@prefix rdf:  <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix xsd:  <http://www.w3.org/2001/XMLSchema#> .
@prefix skos: <http://www.w3.org/2004/02/skos/core#> .

# Generated by build_baseball.py. Edit the script, not this file.

<https://example.com/ontology/baseball> a owl:Ontology ;
    rdfs:label "Baseball ontology" ; owl:versionInfo "3.0.0" ;
    rdfs:comment "Bronze: entities and events at their finest grain. Silver: counts of events. Gold: measures and rates through OPS." .

############################################################
# LAYERS
############################################################
bb:Entity a owl:Class ; rdfs:label "Entity" ; rdfs:comment "Bronze: a thing events refer to." .
bb:Event a owl:Class ; rdfs:label "Event" ; rdfs:comment "Bronze: something that happened, one record each." .
bb:Count a owl:Class ; rdfs:label "Count" ; rdfs:comment "Silver: the number of an event's records in a defined class." .
bb:Metric a owl:Class ; rdfs:label "Metric" .
bb:BaseMeasure a owl:Class ; rdfs:subClassOf bb:Metric ; rdfs:label "Base measure" ; rdfs:comment "Gold: a weighted, signed sum." .
bb:DerivedRatio a owl:Class ; rdfs:subClassOf bb:Metric ; rdfs:label "Derived ratio" ; rdfs:comment "Gold: a ratio, or a sum of ratios." .
bb:Dimension a owl:Class ; rdfs:label "Dimension" .
bb:MetricInput a owl:Class ; rdfs:label "Metric input" .
''']
    o.append('\n############################################################\n# BRONZE: ENTITIES\n############################################################')
    for id_, iri, label, note, attrs in ENTITIES:
        o.append(f"{iri} a owl:Class ; rdfs:subClassOf bb:Entity ; rdfs:label {lit(label)}" + (f" ;\n    rdfs:comment {lit(note)}" if note else '') + " .")
    o.append('''
bb:Hitter a owl:Class ; rdfs:subClassOf bb:Player ; rdfs:label "Hitter" ;
    owl:equivalentClass [ a owl:Restriction ; owl:onProperty [ owl:inverseOf bb:batter ] ; owl:someValuesFrom bb:PlateAppearance ] ;
    rdfs:comment "A role, not a kind of person: any player who is the batter in at least one plate appearance." .
bb:Pitcher a owl:Class ; rdfs:subClassOf bb:Player ; rdfs:label "Pitcher" ;
    owl:equivalentClass [ a owl:Restriction ; owl:onProperty [ owl:inverseOf bb:thrownBy ] ; owl:someValuesFrom bb:Pitch ] ;
    rdfs:comment "A role: any player who throws at least one pitch. A two-way player is both." .''')
    o.append('\n############################################################\n# BRONZE: EVENTS\n############################################################')
    for id_, iri, label, grain, note, attrs, dims in EVENTS:
        o.append(f"{iri} a owl:Class ; rdfs:subClassOf bb:Event ; rdfs:label {lit(label)} ;\n    skos:scopeNote {lit(grain)}"
                 + (f" ;\n    rdfs:comment {lit(note)}" if note else '') + " .")
    o.append('''bb:AtBat a owl:Class ; rdfs:subClassOf bb:PlateAppearance ; rdfs:label "At-bat" ;
    owl:equivalentClass [ owl:intersectionOf ( bb:PlateAppearance
        [ a owl:Restriction ; owl:onProperty bb:hasOutcome ; owl:someValuesFrom [ a owl:Restriction ; owl:onProperty bb:isAtBat ; owl:hasValue true ] ] ) ] ;
    rdfs:comment "Not an event of its own: the plate appearances whose outcome counts as an at-bat." .''')
    o.append('\n############################################################\n# BRONZE: RELATIONSHIPS\n############################################################')
    by_id = {n['id']: n for n in graph['nodes']}
    for frm, name, iri, to in RELATIONSHIPS:
        note = REL_NOTES.get(name)
        o.append(f"{iri} a owl:ObjectProperty , owl:FunctionalProperty ; rdfs:domain {by_id[frm]['iri']} ; rdfs:range {by_id[to]['iri']}"
                 + (f" ;\n    rdfs:comment {lit(note)}" if note else '') + " .")
    o.append('\n############################################################\n# BRONZE: ATTRIBUTES\n############################################################')
    by_name = {}
    for nid, iri, *_rest in ENTITIES + EVENTS:
        attrs = _rest[2] if len(_rest) == 3 else _rest[3]
        for a in attrs:
            by_name.setdefault(a['name'], (a, []))[1].append(iri)
    for name, (a, domains) in by_name.items():
        dom = domains[0] if len(domains) == 1 else '[ owl:unionOf ( ' + ' '.join(domains) + ' ) ]'
        if a.get('ref'):
            prop = 'bb:hasOutcome' if name == 'outcome' else 'bb:pitchResult'
            o.append(f"{prop} a owl:ObjectProperty , owl:FunctionalProperty ; rdfs:domain {dom} ; rdfs:range {a['ref']}"
                     + (f" ;\n    rdfs:comment {lit(a['note'])}" if a.get('note') else '') + " .")
        else:
            o.append(f"bb:{camel(name)} a owl:DatatypeProperty ; rdfs:domain {dom} ; rdfs:range {XSD[a['type']]}"
                     + (f" ;\n    rdfs:comment {lit(a['note'])}" if a.get('note') else '') + " .")
    o.append('''
############################################################
# BRONZE: REFERENCE VALUES
############################################################
bb:OutcomeType a owl:Class ; rdfs:label "Plate-appearance outcome type" .
bb:PitchResult a owl:Class ; rdfs:label "Pitch result" .
bb:code a owl:DatatypeProperty ; rdfs:range xsd:string .
bb:isAtBat a owl:DatatypeProperty ; rdfs:domain bb:OutcomeType ; rdfs:range xsd:boolean .
bb:isHit a owl:DatatypeProperty ; rdfs:domain bb:OutcomeType ; rdfs:range xsd:boolean .
bb:totalBases a owl:DatatypeProperty ; rdfs:domain bb:OutcomeType ; rdfs:range xsd:nonNegativeInteger .
bb:onBaseForOBP a owl:DatatypeProperty ; rdfs:domain bb:OutcomeType ; rdfs:range xsd:boolean .
bb:inOBPDenominator a owl:DatatypeProperty ; rdfs:domain bb:OutcomeType ; rdfs:range xsd:boolean .''')
    for code, ind, label, cid, ab, hit, bases, ob, den in OUTCOMES:
        o.append(f"{ind} a bb:OutcomeType ; rdfs:label {lit(label)} ; bb:code {lit(code)} ; bb:isAtBat {str(ab).lower()} ; "
                 f"bb:isHit {str(hit).lower()} ;\n    bb:totalBases {bases} ; bb:onBaseForOBP {str(ob).lower()} ; bb:inOBPDenominator {str(den).lower()} .")
    for code, ind, label in PITCH_RESULTS:
        o.append(f"{ind} a bb:PitchResult ; rdfs:label {lit(label)} ; bb:code {lit(code)} .")
    o.append('''
############################################################
# DIMENSIONS (paths from an event along its relationships)
############################################################
bb:hasDimension a owl:ObjectProperty ; rdfs:domain bb:Event .
bb:dimension a owl:ObjectProperty ; rdfs:range bb:Dimension .
bb:path a owl:DatatypeProperty ; rdfs:range xsd:string .''')
    for k, v in DIMENSIONS.items():
        o.append(f"{k} a bb:Dimension ; rdfs:label {lit(v)} .")
    for id_, iri, label, grain, note, attrs, dims in EVENTS:
        o.append(f"{iri} bb:hasDimension " + " ,\n    ".join(f"[ bb:dimension {d} ; bb:path {lit(p)} ]" for d, p in dims) + " .")
    o.append('''
############################################################
# SILVER: COUNTS (each counts the members of a defined class of events)
############################################################
bb:countsEvent a owl:ObjectProperty ; rdfs:domain bb:Count .
bb:countsMembersOf a owl:ObjectProperty ; rdfs:domain bb:Count ; rdfs:comment "The defined class whose members are counted." .''')
    for code, ind, label, cid, *_ in OUTCOMES:
        if not cid:
            continue
        cls = ind + 'PlateAppearance'
        o.append(f"{cls} a owl:Class ; rdfs:label {lit(label + ' plate appearance')} ;\n"
                 f"    owl:equivalentClass [ owl:intersectionOf ( bb:PlateAppearance [ a owl:Restriction ; owl:onProperty bb:hasOutcome ; owl:hasValue {ind} ] ) ] .")
        n = by_id[cid]
        o.append(f"{n['iri']} a bb:Count ; rdfs:label {lit(n['label'])} ; bb:countsEvent bb:PlateAppearance ; bb:countsMembersOf {cls}"
                 + (f" ;\n    skos:note {lit(n['note'])}" if n.get('note') else '') + " .")
    o.append('''
############################################################
# GOLD: MEASURES AND RATES
############################################################
bb:hasInput a owl:ObjectProperty ; rdfs:domain bb:Metric ; rdfs:range bb:MetricInput .
bb:input a owl:ObjectProperty ; rdfs:domain bb:MetricInput .
bb:sign a owl:DatatypeProperty ; rdfs:domain bb:MetricInput ; rdfs:range xsd:integer .
bb:weight a owl:DatatypeProperty ; rdfs:domain bb:MetricInput ; rdfs:range xsd:decimal .
bb:role a owl:DatatypeProperty ; rdfs:domain bb:MetricInput ; rdfs:range xsd:string .
bb:operator a owl:DatatypeProperty ; rdfs:domain bb:Metric ; rdfs:range xsd:string .
bb:formula a owl:DatatypeProperty ; rdfs:domain bb:Metric ; rdfs:range xsd:string .''')
    inputs = {}
    for e in graph['edges']:
        if 'sign' in e or 'role' in e:
            inputs.setdefault(e['to'], []).append(e)
    for n in graph['nodes']:
        if n['kind'] not in ('base_measure', 'derived_ratio'):
            continue
        cls = 'bb:BaseMeasure' if n['kind'] == 'base_measure' else 'bb:DerivedRatio'
        parts = []
        for e in inputs[n['id']]:
            src = by_id[e['from']]['iri']
            if 'role' in e:
                parts.append(f"[ a bb:MetricInput ; bb:input {src} ; bb:role {lit(e['role'])} ]")
            else:
                parts.append(f"[ a bb:MetricInput ; bb:input {src} ; bb:sign {e['sign']}" + (f" ; bb:weight {e['weight']}" if 'weight' in e else '') + " ]")
        o.append(f"{n['iri']} a {cls} ; rdfs:label {lit(n['label'])} ;\n    bb:operator {lit(n['operator'])} ; bb:formula {lit(n['formula'])} ;\n"
                 f"    bb:hasInput " + " ,\n        ".join(parts) + (f" ;\n    skos:note {lit(n['note'])}" if n.get('note') else '') + " .")
    return "\n".join(o) + "\n"


def main():
    graph = build_graph()
    (HERE / 'baseball_graph.json').write_text(json.dumps(graph, indent=2, ensure_ascii=False), encoding='utf-8')
    (HERE / 'baseball_ontology.ttl').write_text(build_ttl(graph), encoding='utf-8')
    kinds = {}
    for n in graph['nodes']:
        kinds[n['kind']] = kinds.get(n['kind'], 0) + 1
    print(f"wrote baseball_graph.json ({len(graph['nodes'])} nodes: {kinds}; {len(graph['edges'])} edges) and baseball_ontology.ttl")


if __name__ == '__main__':
    main()

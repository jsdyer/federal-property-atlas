from edition import PROVINCES, source, elements, txt, num, coordinates, save
URL='https://map-carte.tbs-sct.gc.ca/dfrp-rbif/oddo/dfrp-rbif.zip'
CATALOG='https://open.canada.ca/data/en/dataset/08013e71-101a-457c-af76-c7b13a08ff64'
SITES='https://map-carte.tbs-sct.gc.ca/fcsi-rscf/oddo/fcsi-rscf.zip'
SITES_PAGE='https://open.canada.ca/data/en/dataset/1d42f7b9-1549-40aa-8ac6-0e0302ff2902'


def site_regions(rows, raw):
    """A property can cross provincial borders. Resolve each site by its own ID."""
    properties = {}
    groups = {}
    for row in rows:
        for site_id in row['contaminated']:
            if properties.setdefault(site_id, row['property']) != row['property']:
                raise ValueError('Site linked to different directory properties: '+site_id)
            groups.setdefault(site_id, set()).add(row['group'])
    if not properties:
        raise ValueError('No directory site links found')

    matched = set()
    overrides = {}
    for site in elements(raw, {'Site'}):
        site_id = site.get('FederalSiteIdentifier')
        if site_id not in properties:
            continue
        if site_id in matched or txt(site, 'PropertyNumber') != properties[site_id]:
            raise ValueError('Ambiguous federal property and site link: '+site_id)
        matched.add(site_id)
        region = PROVINCES.get(txt(site, 'Location/Province'))
        # Keep only exceptions. A null value opens the inventory with nationwide
        # and unassigned records, instead of guessing a province from the parcel.
        if groups[site_id] != {region}:
            overrides[site_id] = region
    if len(matched) != len(properties):
        raise ValueError('Missing linked records in the federal sites inventory')
    return overrides


def records(raw):
    for site in elements(raw,{'Property'}):
        property_id=txt(site,'Property_Number')
        sites=[s.get('FederalSiteIdentifier') for s in site.findall('.//FederalContaminatedSites/Site') if s.get('FederalSiteIdentifier')]
        for p in site.findall('Parcels/Parcel'):
            prov=txt(p,'Location/Province_E')
            if p.find('Location').get('type') == 'foreign':continue
            if prov not in PROVINCES:raise ValueError('Unexpected domestic region: '+prov)
            key=p.get('Number')
            if not property_id or key is None:raise ValueError('Missing parcel identifier')
            buildings=[(txt(s,'Structure_Name_E'),txt(s,'Construction_Year'),txt(s,'Condition_E')) for s in p.findall('Structures/Structure')]
            yield {'group':PROVINCES[prov],'id':property_id+'-'+key,'title':txt(site,'Property_Name_E') or 'Unnamed property',
                   'place':txt(p,'Location/Municipality_E') or txt(p,'Location/Place_Name_EN'),'province':prov,'kind':txt(site,'Primary_Use_E'),
                   'status':txt(site,'Interest_Type_E'),'owner':txt(site,'Custodian/Name_E'),'address':txt(site,'Address_E'),
                   'geo':coordinates(txt(p,'Location/Latitude'),txt(p,'Location/Longitude')),
                   'accuracy':num(txt(p,'Location/Positional_Accuracy')),'land':num(txt(p,'Land_Area')),'floor':num(txt(p,'Floor_Area')),
                   'buildings':num(txt(p,'Building_Count')),'structures':buildings,'contaminated':list(dict.fromkeys(sites)),
                   'updated':site.get('lastModifiedDate','')[:10],'property':property_id,'parcel':key}
HERITAGE_PAGE='https://open.canada.ca/data/en/dataset/49d5ba7d-d860-40d9-9183-892979e4acbe'
HERITAGE=HERITAGE_PAGE.replace('/en/','/')+'/resource/682d1e12-26dd-4d30-bb40-f04658502bcd/download/dataset-of-federal-heritage-designations-as-of-march-31-2026.csv'
# Reviewed property-to-designation references in Parks Canada’s March 2026 edition.
MATCHES={'17454':['98','8083','14432'],'17109':['87'],'17414':['99'],'02990':['278'],
         '03640':['303'],'02893':['299'],'02778':['318'],'02991':['281'],
         '12705':['131'],'56481':['151'],'00345':['219'],'01725':['236'],'00394':['244'],
         '09412':['503'],'56523':['580'],'06707':['602'],'06959':['627'],'14442':['731'],
         '19958':['782'],'02078':['2710']}
def join_heritage(rows,raw):
    import csv,io
    entries={r['Directory of Federal Heritage Designations Identifier']:r for r in csv.DictReader(io.StringIO(raw.decode('cp1252',errors='replace')))}
    matches=set()
    for row in rows:
        refs=MATCHES.get(row['property'],[])
        row['heritage']=[]
        for key in refs:
            r=entries[key]
            if r['Province or territory']!=row['province']:raise ValueError('Heritage reference changed')
            row['heritage'].append([key,r['Designation name'],r['Designation type'],r['Designation date']])
        if refs:matches.add(row['property'])
    if matches!=set(MATCHES):raise ValueError('A reviewed property reference vanished')
if __name__=='__main__':
    rows=list(records(source(URL,'dfrp.zip')))
    join_heritage(rows,source(HERITAGE,'heritage.csv'))
    regions=site_regions(rows,source(SITES,'fcsi.zip'))
    from collections import Counter
    from edition import ROOT
    import gzip,json
    counts=Counter(r['group'] for r in rows)
    if set(counts)!=set(PROVINCES.values()) or len(rows)<15000:raise ValueError('Unexpected regional coverage')
    for group,count in counts.items():
        old=ROOT/'data'/(group+'.json.gz')
        if old.exists() and count<.8*len(json.loads(gzip.decompress(old.read_bytes()))):
            raise ValueError('Review large parcel count drop in '+group)
    save(rows, [
        {'name':'Directory of Federal Real Property','url':CATALOG,'download':URL},
        {'name':'Parks Canada heritage designations (March 2026)','url':HERITAGE_PAGE,'download':HERITAGE},
        {'name':'Federal Contaminated Sites Inventory','url':SITES_PAGE,'download':SITES},
    ], {'properties':len({r['property'] for r in rows}), 'siteRegions':regions})

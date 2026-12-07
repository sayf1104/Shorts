import copy

from conftest import good_script, good_sources
from studio import research, script


def test_credibility():
    assert research.credibility("https://www.nasa.gov/x") == "official"
    assert research.credibility("https://science.nasa.gov/x") == "official"
    assert research.credibility("https://en.wikipedia.org/wiki/A") == "not_a_source"
    assert research.credibility("https://randomblog.example/a") is None


def test_research_valid():
    err, warn = research.validate(good_sources())
    assert err == []
    assert any("telt niet als bron" in w for w in warn)  # wikipedia


def test_key_claim_needs_two_credible_domains():
    d = good_sources()
    d["claims"][0]["sources"] = ["S1", "S3"]  # NASA + Wikipedia = maar 1 betrouwbare
    err, _ = research.validate(d)
    assert any("C1" in e and "minimaal 2" in e for e in err)


def test_same_site_twice_is_not_two_sources():
    d = good_sources()
    d["sources"][1]["url"] = "https://www.nasa.gov/other"
    err, _ = research.validate(d)
    assert any("C1" in e for e in err)


def test_missing_source_fields_and_status():
    d = good_sources()
    del d["sources"][0]["published"]
    d["claims"][1]["status"] = "probably"
    err, _ = research.validate(d)
    assert any("published" in e for e in err) and any("status" in e for e in err)


def test_script_valid():
    err, warn = script.validate(good_script(), good_sources())
    assert err == [], err
    assert script.word_count(good_script()) == 96


def test_script_word_limits():
    err, _ = script.validate(good_script(words_per_scene=6), good_sources())
    assert any("gesproken woorden" in e for e in err)


def test_script_claims_rules():
    s = good_script()
    s["scenes"][3]["claims"] = ["C9"]
    s["scenes"][4]["claims"] = ["C2"]  # theory, tekst zonder voorzichtige woorden
    del s["scenes"][5]["claims"]
    err, _ = script.validate(s, good_sources())
    assert any("C9" in e for e in err)
    assert any("theory" in e for e in err)
    assert any("'claims' ontbreekt" in e for e in err)
    s2 = copy.deepcopy(s)
    s2["scenes"][3]["claims"] = []
    del s2["scenes"][5]
    s2["scenes"][4]["text"] = "Some believe it may have been a storm, but nobody knows for sure today."
    err2, _ = script.validate(s2, good_sources())
    assert not any("theory" in e for e in err2)


def test_unverified_claim_rejected():
    src = good_sources(); src["claims"][0]["status"] = "unverified"
    err, _ = script.validate(good_script(), src)
    assert any("unverified" in e for e in err)


def test_markdown():
    md = script.to_markdown(good_script(), good_sources())
    assert "| 2 |" in md and "C1 (confirmed)" in md


def test_same_organisation_counts_once():
    d = good_sources()
    d["sources"][1]["url"] = "https://spinoff.nasa.gov/x"
    err, _ = research.validate(d)
    assert any("C1" in e for e in err)
    assert research.organisation("https://news.lockheedmartin.com/a") == "lockheedmartin.com"

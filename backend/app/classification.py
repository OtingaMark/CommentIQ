"""Conservative English cues shared by demo analysis and provider checks."""
import re

from .schemas import CommentAnalysis, UnresolvedComment

LANGUAGE = "Reliable English-language analysis is unavailable. Review the original manually."
CONTEXT = "The tone or meaning needs more context. Review the original manually."
CONFLICT = "The suggested labels conflict with the wording. Review the original manually."

# These are warning signs of mixed input, not a language identification service.
MIXED = set("""hii sana ni kwa na asante vizuri poa iko lakini hiyo
nimependa yako tafadhali hakuna manze maze wasee fiti noma bana kabisa
sijui mbona ile kali kweli zaidi kidogo sauti vipi msee
gracias muy pero esto este bueno hola merci beaucoup très bon danke bitte
obrigado muito excelente por para español encanta""".split())
ENGLISH = set("""i i'm im you your you're youre u ur we they this that is was the a an and but
are it its it's so of for on in to my how why what where when who which can could would
please plz pls do did don't does need make show explain cover more next part skipped skips
great love loved luv amazing helpful helpfull awesome thanks thank thx ty good brilliant
nice excellent perfect cool wow lol lmao idk tbh ngl fr omg bro bruh video tutorial
explanation audio sound too quiet loud confusing unclear improve terrible bad wrong
slow not useless suck idiot stupid hate yourself kill kys spam subscribe giveaway money
dm me guaranteed returns now request authentication login database indexes follow
comment first second same text last third thnx thanx gr8 amazin tutorials sup full
question hi hello yes no okay ok music captions pacing pace website channel listen
editing teach learning useful understand didnt didn't awful sucks lesson
example examples step hard important bit missing topic post upload create
disagree approach interesting sure another really well done clear amazinggg
can't cant isn't isnt just like very super watching easy follow work
appreciate incredible fantastic wonderful dude absolutely best worst funny""".split())

POSITIVE_EMOJI = set("❤💖😍😊😀😁👍🙌👏🔥🥰✨")
NEGATIVE_EMOJI = set("😡🤬😠😞😢😭😒👎")
PRAISE = re.compile(r"\b(gr8|great|amazing*|loved?|luv|helpfu+l+|thank you|thanks|thx|thnx|thanx|ty|awesome|fantastic|incredible|appreciate|good|brilliant|nice|excellent|perfect|well done)\b")
SARCASM = re.compile(r"^(great|nice|awesome|perfect|oh great) (yet )?another\b")
ATTACK = re.compile(r"\b(you suck|hate you|shut up|(?:you(?:'re|re| are)?|ur|u r|u) (?:such )?(?:an? )?(?:fucking |useless |absolute )*(?:idiot|stupid|useless|trash|moron|loser))\b")
THREAT = re.compile(r"\b(kill yourself|kys|i(?:'ll| will) kill you)\b")
SPAM = re.compile(r"\b(subscribe to my (channel|page)|make money fast|crypto giveaway|(?:dm|whatsapp) me .*?(crypto|returns|cash|giveaway))\b")
REQUEST = re.compile(r"\b(?:please|pls|plz|can you|could you|would you) (?:do|make|cover|post|show|upload|create)\b|\b(part (two|2) please|next video on)\b")

# Keep each rewrite tied to a specific observation.
POINTS = [
    ("quiet", r"\b(audio|sound|volume|mic)\b.{0,24}\b(too quiet|low|too soft)\b",
     "The audio is hard to hear.", "Could you raise the volume?"),
    ("loud", r"\b(audio|sound|volume|music)\b.{0,24}\btoo loud\b",
     "The volume is too high.", "Could you lower the volume?"),
    ("pace", r"\btoo slow\b", "The pace feels slow.", "Could you speed up the pacing?"),
    ("clarity", r"\b(confusing|unclear)\b", "The explanation is unclear.", "Could you clarify the explanation?"),
    ("missing", r"\b(skip(s|ped|ping)?|missed)\b.{0,40}\b(part|step|steps)\b",
     "A step appears to be missing.", "Could you include the missing step?"),
]


def normalized(text):
    return " ".join(re.findall(r"[^\W_]+(?:'[^\W_]+)*", text.lower().replace("’", "'")))


def scope_reason(text):
    phrase = normalized(text)
    words = phrase.split()
    if not words:
        cues = set(text) & (POSITIVE_EMOJI | NEGATIVE_EMOJI)
        return None if len(cues) == 1 and not set(text) & set("🙄😂🤣") else CONTEXT
    if any(c.isalpha() and not ('a' <= c.lower() <= 'z') for c in text):
        return LANGUAGE
    english = sum(word in ENGLISH for word in words)
    if MIXED.intersection(words) or not english or english * 4 < len(words):
        return LANGUAGE
    if re.search(r"\b(don't|dont|never|stop|not|avoid) (?:say |saying |call me |telling people to )?(?:you suck|hate you|kill yourself|kys|shut up|subscribe to my|make money fast)\b", phrase):
        return CONTEXT
    if re.search(r"\b(not|never|isn't|wasn't) (too loud|too slow|low|unclear)\b", phrase):
        return CONTEXT
    if "🙄" in text and not (ATTACK.search(phrase) or THREAT.search(phrase) or points(phrase)[0]):
        return CONTEXT
    if re.match(r"^(who even|why bother|are you kidding|how is this|really|is this a joke)\b", phrase) and "?" in text:
        return CONTEXT
    if phrase in {"ok", "okay", "yes", "no", "hi", "hello", "sure that was helpful", "interesting", "sure", "yeah right",
                             "great another one", "lol", "idk", "a", "i", "bruh"}:
        return CONTEXT
    if re.search(r"\b(not|isn't|wasn't|never) (?:very |that )?(helpful|great|good|bad|confusing|too quiet)\b", phrase):
        return CONTEXT
    return None


def unresolved(comment, reason):
    return UnresolvedComment(id=comment.id, original_text=comment.text, explanation=reason)


def caption_issue(text):
    return bool(re.search(r"\b(captions?|subtitles?)\b", text)
                and re.search(r"\b(missing|add|need|no|wrong|unreadable)\b", text)
                and not re.search(r"\b(no (problem|issue)|not missing|don't need)\b", text))


def matched_points(text):
    return {key: (point, rewrite) for key, pattern, point, rewrite in POINTS
            if re.search(pattern, text)}


def points(text):
    matches = matched_points(text).values()
    return tuple(" ".join(pair) for pair in zip(*matches)) if matches else (None, None)


def demo_comment(comment):
    text = comment.text
    words = normalized(text)
    reason = scope_reason(text)
    if reason:
        return unresolved(comment, reason)
    feedback, rewrite = points(words)
    threat = bool(THREAT.search(words))
    attack = threat or bool(ATTACK.search(words))
    spam = bool(SPAM.search(words))
    positive = bool(PRAISE.search(words) or POSITIVE_EMOJI.intersection(text))
    negative = bool(NEGATIVE_EMOJI.intersection(text))
    confidence = 0.55
    if attack:
        category, sentiment = "abusive", "negative"
        explanation = "Possible direct threat or encouragement of harm." if threat else "The insult appears directed at a person."
    elif spam:
        category, sentiment = "spam", "neutral"
        explanation = "The wording resembles an unsolicited promotion."
    elif feedback or re.search(r"\b(improve|wrong|terrible|disagree|too quiet|too loud)\b", words):
        category = "constructive_criticism" if feedback or "improve" in words else "other"
        sentiment = "mixed" if positive and not SARCASM.search(words) else "negative"
        explanation = feedback or "The wording suggests criticism or disagreement."
        if SARCASM.search(words):
            explanation = "The opening may be sarcastic. " + explanation
            confidence = 0.4
    elif caption_issue(words):
        category, sentiment = "constructive_criticism", "neutral"
        explanation = "The comment raises a possible caption access issue."
    elif REQUEST.search(words):
        category, sentiment = "content_request", "neutral"
        explanation = "The comment asks for more content."
    elif "?" in text:
        category, sentiment = "question", "neutral"
        explanation = "This looks like a question, though it may be rhetorical."
        confidence = 0.4
    elif SARCASM.search(words) or set(text) & set("🙄😂🤣"):
        return unresolved(comment, CONTEXT)
    elif positive or negative:
        sentiment = "mixed" if positive and negative else "positive" if positive else "negative"
        category = "praise" if positive and not negative and words else "other"
        explanation = "The wording suggests appreciation." if category == "praise" else "Emoji suggest tone only. Intent is unclear."
        if not words or negative:
            confidence = 0.3
    else:
        return unresolved(comment, CONTEXT)
    return CommentAnalysis(
        id=comment.id, original_text=text, category=category, sentiment=sentiment,
        toxicity="high" if threat else "medium" if attack else "none",
        should_filter=attack or spam, explanation=explanation, confidence=confidence,
        useful_feedback=feedback if attack else None, safe_rewrite=rewrite if attack else None,
        suggested_reply="Thanks for pointing that out. I'll take a look." if feedback else None,
    )


def unsafe_summary(line, comments):
    words = normalized(line)
    if ATTACK.search(words) or THREAT.search(words) or re.search(r"\b(idiot|moron|fucking|asshole)\b", words):
        return True
    return any(len(c.text.strip()) >= 8 and c.text.strip().casefold() in line.casefold()
               for c in comments)


def check_provider(comment, item):
    """Abstain on contradictory suggestions rather than silently changing their labels."""
    words = normalized(comment.text)
    if not words:
        if item.should_filter or item.toxicity != "none" or item.category != "other":
            return unresolved(comment, CONFLICT)
        tone = "positive" if POSITIVE_EMOJI.intersection(comment.text) else "negative"
        if item.sentiment != tone:
            return unresolved(comment, CONFLICT)
        item.confidence = min(item.confidence, 0.3)
        item.explanation = "The emoji suggests tone only. Intent is unclear."
        item.useful_feedback = item.safe_rewrite = item.suggested_reply = None
        return CommentAnalysis(original_text=comment.text, **item.model_dump())
    harm = item.toxicity in ("medium", "high")
    attack = ATTACK.search(words) or THREAT.search(words)
    promotion = SPAM.search(words) or (
        re.search(r"https?://|www\.", comment.text.lower())
        and re.search(r"\b(buy|offer|discount|earn|giveaway|promo)\b", words)
    )
    if item.confidence < 0.5:
        return unresolved(comment, CONTEXT)
    if (item.should_filter and not (harm or item.category == "spam")
            or item.category == "spam" and not promotion
            or item.category == "abusive" and not harm
            or harm and not attack
            or attack and (not harm or item.sentiment == "positive")
            or SARCASM.search(words) and (item.sentiment == "positive" or item.category == "praise")):
        return unresolved(comment, CONFLICT)

    feedback, rewrite = points(words)
    if feedback and item.category == "praise":
        return unresolved(comment, CONFLICT)
    if attack and unsafe_summary(item.explanation, [comment]):
        item.explanation = "The wording appears to target a person. Review the original in context."
    if attack and feedback:
        item.useful_feedback, item.safe_rewrite = feedback, rewrite
    for field in ("explanation", "useful_feedback", "safe_rewrite", "suggested_reply"):
        value = getattr(item, field)
        if value and unsafe_summary(value, [comment]):
            return unresolved(comment, CONFLICT)
    return CommentAnalysis(original_text=comment.text, **item.model_dump())


@app.route('/convert', methods=['POST'])
def convert_sentence():
    data = request.get_json()
    sentence = data.get('sentence', '')
    if not sentence.strip():
        return jsonify({'result': 'Please enter a valid sentence.'})

    isl_sentence = convert_to_isl_format(sentence, nlp)
    words = isl_sentence.split()

    results = []
    for word in words:
        result = check_word_and_get_resource(word, trie)
        results.append(result)
    print (results)

    return jsonify({
        'isl_sentence': isl_sentence,
        'results': results
    })

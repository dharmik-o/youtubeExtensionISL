#import os
#import sys
#import time

from flask import Flask,request,render_template,send_from_directory,jsonify

app =Flask(__name__,static_folder='static', static_url_path='')


#BASE_DIR = os.path.dirname(os.path.realpath(__file__))



@app.route('/',methods=['GET'])
def index():
	return render_template('index.html')


@app.route('/',methods=['GET','POST'])
def flask_test():
    text = request.form.get('text') #gets the text data from input field of front end
    print("text is", text)
    if(text==""):
        return ""
    final_words_dict = {}
    words = text.split()
    print(words)
    for i,word in enumerate(words,start=1):
        final_words_dict[i]=word;
    return final_words_dict;


# serve sigml files for animation
@app.route('/static/<path:path>')
def serve_signfiles(path):
	print("here");
	return send_from_directory('static',path)


if __name__=="__main__":
    app.run(host='0.0.0.0')

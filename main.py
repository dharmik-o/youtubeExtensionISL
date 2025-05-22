import os
import sys
import time
import ssl

ssl._create_default_https_context = ssl._create_unverified_context
from flask import Flask,request,render_template,send_from_directory,jsonify

app =Flask(__name__,static_folder='static', static_url_path='')


@app.route('/',methods=['GET'])
def index():
	return render_template('index.html')


@app.route('/',methods=['GET','POST'])
def flask_test():
	text = request.form.get('text') #gets the text data from input field of front end
	print("text is", text)
	if(text==""):
		return "";
	take_input(text)

	# # fills the json 
	# for words in final_output_in_sent:
	# 	for i,word in enumerate(words,start=1):
	# 		final_words_dict[i]=word;

	# print("---------------Final words dict--------------");

	# for key in final_words_dict.keys():
	# 	if len(final_words_dict[key])==1:
	# 		final_words_dict[key]=final_words_dict[key].upper()
	# print(final_words_dict)

	# print(final_words_dict)

	# return final_words_dict;


# serve sigml files for animation
@app.route('/static/<path:path>')
def serve_signfiles(path):
	print("here");
	return send_from_directory('static',path)


if __name__=="__main__":
    app.run(host='0.0.0.0')

// prevents the user from entering bad characters in input that could break the python code :(
$("input").on("keypress", function (e) {
  if (e.keyCode == 13) {
    return true;
  }
  if (
    (e.which < 48 && e.which != 32) ||
    (e.which > 57 && e.which < 65) ||
    (e.which > 90 && e.which < 97) ||
    e.which > 122
  ) {
    e.preventDefault();
  }
  // console.log(e.keyCode)
});

var wordArrayJson = [];
// makes a li for available words in signFiles

function test_list() {
  let ul = document.querySelector(".test_list");
  fetch("static/js/sigmlFiles.json")
    .then((response) => response.json())
    .then((data) => {
      data.forEach((e) => {
        // let word = e.name;
        let tempjson = { word: e.name };
        wordArrayJson.push(tempjson);
        let li = document.createElement("li");
        //  li.appendChild(document.createTextNode(e.name));
        li.innerHTML = `<a href="#player" onclick="setSiGMLURL('SignFiles/${e.name}.sigml');" > ${e.name}</a>`;
        ul.appendChild(li);
        // console.log(e.name);
      });
    });
}
test_list();

// word array for playing words
var wordArray = [];

// stops a tag from redirecting
$("a").click(function (event) {
  event.preventDefault();
});

// stops submit button from submitting the form
let form = document.getElementById("form");
form.addEventListener("submit", function (event) {
  event.preventDefault();
});

let sub = document.getElementById("submit");
sub.addEventListener("click", () => {
  let input = document.getElementById("text").value;
  console.log("INPUT is ", input);

  $.ajax({
    url: "/process_text",
    type: "POST",
    contentType: "application/json",
    data: JSON.stringify({ text: input }),
    success: function (res) {
      if (res.results) {
        wordArray = res.results; // Store the full results array
        const islWords = res.results
          .filter(item => item.type === 'ISL')
          .map(item => item.word);
        
        play_each_word();
        display_isl_text(islWords);
      } else {
        console.error("Invalid response structure from backend:", res);
      }
    },
    error: function (xhr) {
      console.log(xhr);
    },
  });
});

function display_isl_text(words) {
  let p = document.getElementById("isl_text");
  p.textContent = words.join(" ");
}
// displays currently playing word/letter
function display_curr_word(word) {
  let p = document.querySelector(".curr_word_playing");
  p.textContent = word;
  p.style = "color:Red; font-size:24px;font-decoration:bold;";
}

// displays error message if some error is there
function display_err_message() {
  let p = document.querySelector(".curr_word_playing");
  p.textContent =
    "Some error occurred (Probably Sigml file of the word/letter is not proper)";
  p.style = "color:Red; font-size:24px;font-decoration:bold;";
}

// converts the returned  json to array
function convert_json_to_arr(words) {
  wordArray = Array.isArray(words) ? words : Object.values(words);
  console.log("wordArray", wordArray);
}

// --- New functions to handle image display ---
function displayImage(url) {
    const imageContainer = document.getElementById('image-display');
    if (imageContainer) {
        imageContainer.innerHTML = `<img src="${url}" style="max-width: 90%; max-height: 90%; object-fit: contain;">`;
        imageContainer.style.visibility = 'visible';
    }
}

function hideImage() {
    const imageContainer = document.getElementById('image-display');
    if (imageContainer) {
        imageContainer.style.visibility = 'hidden';
    }
}

// plays each word or shows an image
function play_each_word() {
  totalItems = wordArray.length;
  i = 0;
  var int = setInterval(function () {
    if (i == totalItems) {
      if (playerAvailableToPlay) {
        clearInterval(int);
        document.querySelector("#submit").disabled = false;
        hideImage(); // Hide image at the end
      } else {
        display_err_message();
        document.querySelector("#submit").disabled = false;
      }
    } else if (playerAvailableToPlay) {
      const item = wordArray[i];
      if (item.type === 'ISL') {
        hideImage();
        playerAvailableToPlay = false;
        startPlayer("SignFiles/" + item.word + ".sigml");
        display_curr_word(item.word);
        console.log("CURRENTLY PLAYING", item.word);
      } else if (item.type === 'image') {
        displayImage(item.url);
        display_curr_word(item.word + " (image)");
        // No need to set playerAvailableToPlay to false, just wait
      }
      document.querySelector("#submit").disabled = true;
      i++;
    } else {
      let errtext = $(".statusExtra").val();
      console.log(
        "ERROR:- ",
        "Some error occurred (Probably Sigml file of the word/letter is not proper)"
      );
      display_err_message();
      if (errtext.indexOf("invalid") != -1) {
        playerAvailableToPlay = true;
        document.querySelector("#submit").disabled = false;
      }
    }
  }, 1000);
}

// sets the avatarLoaded to true
var loadingTout = setInterval(function () {
  if (tuavatarLoaded) {
    // $("#loading").hide();
    clearInterval(loadingTout);
    console.log("Avatar loaded successfully !");
  }
}, 1500);

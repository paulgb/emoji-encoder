package com.emojiencoder

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.view.View
import android.widget.*
import androidx.appcompat.app.AppCompatActivity
import com.google.android.flexbox.FlexboxLayout

/**
 * Main Activity for the Emoji Encoder app
 * Provides UI for encoding and decoding messages hidden in emojis
 */
class MainActivity : AppCompatActivity() {
    private lateinit var modeSwitch: Switch
    private lateinit var inputText: EditText
    private lateinit var outputText: EditText
    private lateinit var emojiContainer: FlexboxLayout
    private lateinit var alphabetContainer: FlexboxLayout
    private lateinit var errorText: TextView
    private lateinit var emojiSelectorLabel: TextView
    private lateinit var alphabetSelectorLabel: TextView
    private lateinit var copyButton: Button
    private lateinit var pasteButton: Button

    private var selectedEmoji = "😀"
    private var isEncoding = true

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        // Initialize views
        modeSwitch = findViewById(R.id.modeSwitch)
        inputText = findViewById(R.id.inputText)
        outputText = findViewById(R.id.outputText)
        emojiContainer = findViewById(R.id.emojiContainer)
        alphabetContainer = findViewById(R.id.alphabetContainer)
        errorText = findViewById(R.id.errorText)
        emojiSelectorLabel = findViewById(R.id.emojiSelectorLabel)
        alphabetSelectorLabel = findViewById(R.id.alphabetSelectorLabel)
        copyButton = findViewById(R.id.copyButton)
        pasteButton = findViewById(R.id.pasteButton)

        setupModeSwitch()
        setupInputListener()
        setupEmojiSelectors()
        setupCopyPasteButtons()
        updateUI()
    }

    private fun setupModeSwitch() {
        modeSwitch.isChecked = isEncoding
        modeSwitch.setOnCheckedChangeListener { _, isChecked ->
            isEncoding = isChecked
            inputText.setText("") // Clear input when mode changes
            updateUI()
        }
    }

    private fun setupInputListener() {
        inputText.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {}
            override fun afterTextChanged(s: Editable?) {
                processInput()
            }
        })
    }

    private fun setupEmojiSelectors() {
        // Setup emoji selector
        for (emoji in EmojiLists.EMOJI_LIST) {
            val button = createEmojiButton(emoji)
            emojiContainer.addView(button)
        }

        // Setup alphabet selector
        for (letter in EmojiLists.ALPHABET_LIST) {
            val button = createEmojiButton(letter.toString())
            alphabetContainer.addView(button)
        }
    }

    private fun createEmojiButton(emoji: String): Button {
        val button = Button(this)
        button.text = emoji
        button.textSize = 20f
        button.setBackgroundResource(R.drawable.emoji_button_background)
        
        // Set layout params with margin
        val params = FlexboxLayout.LayoutParams(
            FlexboxLayout.LayoutParams.WRAP_CONTENT,
            FlexboxLayout.LayoutParams.WRAP_CONTENT
        )
        params.setMargins(8, 8, 8, 8)
        button.layoutParams = params
        
        button.setOnClickListener {
            selectedEmoji = emoji
            updateEmojiSelection()
            processInput()
        }
        
        return button
    }

    private fun setupCopyPasteButtons() {
        // Copy button
        copyButton.setOnClickListener {
            val text = outputText.text.toString()
            if (text.isNotEmpty()) {
                val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                val clip = ClipData.newPlainText("Encoded Text", text)
                clipboard.setPrimaryClip(clip)
                showToast(getString(R.string.copied_to_clipboard))
            }
        }

        // Paste button
        pasteButton.setOnClickListener {
            val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            val clipData = clipboard.primaryClip
            
            if (clipData != null && clipData.itemCount > 0) {
                val text = clipData.getItemAt(0).text?.toString() ?: ""
                if (text.isNotEmpty()) {
                    inputText.setText(text)
                    showToast(getString(R.string.pasted_from_clipboard))
                } else {
                    showToast(getString(R.string.clipboard_empty))
                }
            } else {
                showToast(getString(R.string.clipboard_empty))
            }
        }
    }

    private fun showToast(message: String) {
        Toast.makeText(this, message, Toast.LENGTH_SHORT).show()
    }

    private fun updateEmojiSelection() {
        // Update emoji buttons
        for (i in 0 until emojiContainer.childCount) {
            val button = emojiContainer.getChildAt(i) as Button
            button.isSelected = button.text.toString() == selectedEmoji
        }
        
        // Update alphabet buttons
        for (i in 0 until alphabetContainer.childCount) {
            val button = alphabetContainer.getChildAt(i) as Button
            button.isSelected = button.text.toString() == selectedEmoji
        }
    }

    private fun updateUI() {
        // Update mode text
        val modeText = if (isEncoding) "Encode" else "Decode"
        modeSwitch.text = modeText

        // Update input hint
        inputText.hint = if (isEncoding) 
            getString(R.string.input_hint_encode)
        else 
            getString(R.string.input_hint_decode)

        // Update output hint
        outputText.hint = if (isEncoding) 
            getString(R.string.output_hint_encode)
        else 
            getString(R.string.output_hint_decode)

        // Enable/disable emoji selectors
        val enabled = isEncoding
        emojiSelectorLabel.alpha = if (enabled) 1.0f else 0.5f
        alphabetSelectorLabel.alpha = if (enabled) 1.0f else 0.5f
        
        for (i in 0 until emojiContainer.childCount) {
            emojiContainer.getChildAt(i).isEnabled = enabled
        }
        for (i in 0 until alphabetContainer.childCount) {
            alphabetContainer.getChildAt(i).isEnabled = enabled
        }

        updateEmojiSelection()
        processInput()
    }

    private fun processInput() {
        val input = inputText.text.toString()
        
        if (input.isEmpty()) {
            outputText.setText("")
            errorText.visibility = View.GONE
            return
        }

        try {
            val result = if (isEncoding) {
                EmojiEncoder.encode(selectedEmoji, input)
            } else {
                EmojiEncoder.decode(input)
            }
            
            outputText.setText(result)
            errorText.visibility = View.GONE
        } catch (e: Exception) {
            outputText.setText("")
            errorText.text = "Error ${if (isEncoding) "encoding" else "decoding"}: Invalid input"
            errorText.visibility = View.VISIBLE
        }
    }
}
